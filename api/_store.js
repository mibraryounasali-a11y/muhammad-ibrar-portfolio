// Shared store + auth + email helpers for the Muhammad Ibrar Portfolio API.
// Storage: seed data ships in ../data.json. Runtime writes go to a JSON file
// in /tmp, which persists for the life of a warm serverless instance.
// NOTE: /tmp resets on cold start / redeploy. For permanent storage, set
// ADMIN_PASSWORD (env) so admin access survives, and treat /tmp data as
// best-effort until a real database is attached.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const TMP_FILE = process.env.MIP_STORE_FILE || '/tmp/mip-store.json';
const SEED_FILE = path.join(__dirname, '..', 'data.json');

let cache = null;

function loadStore() {
  if (cache) return cache;
  let seed = { profile: {}, skills: [], services: [], projects: [], timeline: [], paymentSettings: {}, messages: [], orders: [] };
  try { seed = JSON.parse(fs.readFileSync(SEED_FILE, 'utf8')); } catch (e) { /* seed missing: start empty */ }
  let overlay = null;
  try { overlay = JSON.parse(fs.readFileSync(TMP_FILE, 'utf8')); } catch (e) { /* no overlay yet */ }
  cache = overlay && typeof overlay === 'object' ? Object.assign({}, seed, overlay) : seed;
  if (!Array.isArray(cache.messages)) cache.messages = [];
  if (!Array.isArray(cache.orders)) cache.orders = [];
  return cache;
}

function saveStore() {
  const store = loadStore();
  try { fs.writeFileSync(TMP_FILE, JSON.stringify(store)); } catch (e) { /* /tmp not writable: keep in-memory only */ }
  return store;
}

// ---------- admin auth ----------
function adminConfigured() {
  return !!process.env.ADMIN_PASSWORD;
}

function sessionSecret() {
  return process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || 'mip-dev-secret';
}

function makeToken() {
  return crypto.createHmac('sha256', sessionSecret()).update('mip-admin').digest('hex');
}

function checkPassword(password) {
  if (!adminConfigured() || typeof password !== 'string') return false;
  const a = Buffer.from(password);
  const b = Buffer.from(process.env.ADMIN_PASSWORD);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function isAdmin(req) {
  if (!adminConfigured()) return false;
  const header = (req.headers && (req.headers.authorization || req.headers.Authorization)) || '';
  const token = header.replace(/^Bearer\s+/i, '');
  return token.length > 0 && token === makeToken();
}

// ---------- request helpers ----------
async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string' && req.body.length) {
    try { return JSON.parse(req.body); } catch (e) { return {}; }
  }
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw) return {};
  try { return JSON.parse(raw); } catch (e) { return {}; }
}

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
}

function getQuery(req) {
  try { return new URL(req.url, 'http://localhost').searchParams; } catch (e) { return new URLSearchParams(); }
}

// ---------- email ----------
// Returns 'delivered' only when the provider confirms success, else 'failed'.
// The message is always saved first; saved and delivered are separate states.
async function sendOwnerEmail(subject, bodyText, replyTo) {
  const owner = 'mibraryounasali@gmail.com';
  try {
    if (process.env.WEB3FORMS_KEY) {
      const r = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: process.env.WEB3FORMS_KEY,
          subject,
          from_name: 'Muhammad Ibrar Portfolio',
          email: replyTo || owner,
          message: bodyText
        })
      });
      const out = await r.json().catch(() => ({}));
      return r.ok && out.success !== false ? 'delivered' : 'failed';
    }
    // Fallback: FormSubmit AJAX (needs one-time activation by the owner).
    const r = await fetch('https://formsubmit.co/ajax/' + owner, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ _subject: subject, email: replyTo || owner, message: bodyText })
    });
    const out = await r.json().catch(() => ({}));
    return r.ok && String(out.success) === 'true' ? 'delivered' : 'failed';
  } catch (e) {
    return 'failed';
  }
}

function publicPaymentSettings(store) {
  const ps = store.paymentSettings || {};
  const pub = {};
  for (const key of ['jazzcash', 'nayapay', 'easypaisa']) {
    const m = ps[key] || {};
    pub[key] = {
      enabled: !!m.enabled,
      number: m.enabled ? (m.number || '') : '',
      title: m.enabled ? (m.title || '') : '',
      note: m.note || (m.enabled ? '' : 'Setup pending')
    };
  }
  return pub;
}

function orderRef() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 6; i++) s += chars[crypto.randomInt(chars.length)];
  return 'MI-' + s;
}

module.exports = {
  loadStore, saveStore,
  adminConfigured, makeToken, checkPassword, isAdmin,
  readBody, sendJson, getQuery,
  sendOwnerEmail, publicPaymentSettings, orderRef
};
