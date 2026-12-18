// POST   /api/messages            -> save booking/contact message + email owner
// GET    /api/messages (admin)    -> list messages (newest first)
// PATCH  /api/messages (admin)    -> { id, read } or { id, resend: true }
// DELETE /api/messages (admin)    -> { id }
const crypto = require('crypto');
const { loadStore, saveStore, isAdmin, readBody, sendJson, sendOwnerEmail } = require('./_store');

async function emailFor(msg) {
  const subject = (msg.type === 'booking' ? 'New Project Booking' : 'New Portfolio Message') + ' from ' + msg.name;
  const lines = [
    'Name: ' + msg.name,
    'Email: ' + msg.email,
    msg.service ? 'Service: ' + msg.service : '',
    msg.date ? 'Preferred date: ' + msg.date : '',
    '',
    msg.message
  ].filter(Boolean).join('\n');
  return sendOwnerEmail(subject, lines, msg.email);
}

module.exports = async (req, res) => {
  const store = loadStore();

  if (req.method === 'POST') {
    const body = await readBody(req);
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim();
    const message = String(body.message || '').trim();
    if (!name || !email || !message) return sendJson(res, 400, { error: 'Name, email and message are required.' });
    const msg = {
      id: crypto.randomUUID(),
      type: body.type === 'booking' ? 'booking' : 'contact',
      name, email, message,
      service: String(body.service || ''),
      date: String(body.date || ''),
      read: false,
      emailStatus: 'queued',
      createdAt: new Date().toISOString()
    };
    store.messages.push(msg);
    saveStore();
    msg.emailStatus = await emailFor(msg);
    saveStore();
    return sendJson(res, 201, { ok: true, id: msg.id, emailStatus: msg.emailStatus });
  }

  if (!isAdmin(req)) return sendJson(res, 401, { error: 'Admin login required.' });

  if (req.method === 'GET') {
    return sendJson(res, 200, store.messages.slice().reverse());
  }
  if (req.method === 'PATCH') {
    const body = await readBody(req);
    const msg = store.messages.find(m => m.id === body.id);
    if (!msg) return sendJson(res, 404, { error: 'Message not found.' });
    if (body.resend) {
      msg.emailStatus = await emailFor(msg);
    } else if (typeof body.read === 'boolean') {
      msg.read = body.read;
    }
    saveStore();
    return sendJson(res, 200, { ok: true, emailStatus: msg.emailStatus });
  }
  if (req.method === 'DELETE') {
    const body = await readBody(req);
    store.messages = store.messages.filter(m => m.id !== body.id);
    saveStore();
    return sendJson(res, 200, { ok: true });
  }
  return sendJson(res, 405, { error: 'Method not allowed.' });
};
