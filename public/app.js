'use strict';
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let DATA = null;
let adminToken = localStorage.getItem('mip_admin_token') || '';

const BUILD_CARDS = [
  { n: '01', t: 'Web Development', d: 'Fast, responsive websites and web apps with Laravel, Django and modern JavaScript.', c: '#ff7a1a' },
  { n: '02', t: 'Backend & APIs', d: 'Secure REST APIs, authentication and databases that scale with your product.', c: '#2740a8' },
  { n: '03', t: 'Flutter Apps', d: 'Cross platform mobile apps for Android and iOS from one Dart codebase.', c: '#0e9f6e' },
  { n: '04', t: 'E-Commerce', d: 'Complete online stores with products, cart, orders and payment flows.', c: '#b35400' }
];

const PROOF = [
  { tag: 'CODEALPHA INTERNSHIP', t: 'Full Stack Development', d: 'One month virtual internship program, 10 July to 10 August 2026. Certified with Letter of Recommendation dated 11 August 2026.' },
  { tag: 'CODEALPHA INTERNSHIP', t: 'Artificial Intelligence', d: 'One month virtual internship program, 10 July to 10 August 2026. Certified with Letter of Recommendation dated 11 August 2026.' },
  { tag: 'EDUCATION', t: 'BSIT, Baba Guru Nanak University', d: 'Final year BS Information Technology student, 7th semester ongoing. CGPA 3.53 up to the 6th semester.' }
];

async function api(path, opts) {
  opts = opts || {};
  opts.headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
  if (adminToken) opts.headers.Authorization = 'Bearer ' + adminToken;
  const r = await fetch(path, opts);
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || ('Request failed (' + r.status + ')'));
  return data;
}

/* ---------- render ---------- */
function renderMarquee() {
  const items = ['FULL STACK DEVELOPER', 'LARAVEL', 'FLUTTER', 'REACT', 'BACKEND APIs', 'E-COMMERCE', 'DATABASES'];
  const half = items.map(i => '<span>' + i + ' ✦</span>').join('');
  $('#marqueeTrack').innerHTML = half + half;
}

function renderBuild() {
  $('#buildGrid').innerHTML = BUILD_CARDS.map((c, i) =>
    '<div class="build-card reveal rv-z" style="transition-delay:' + (i * 90) + 'ms"><div class="build-art" style="background:' + c.c + '"></div><div class="build-num">' + c.n + '</div><h3>' + c.t + '</h3><p>' + c.d + '</p></div>'
  ).join('');
}

function renderAbout() {
  const p = DATA.profile || {};
  $('#aboutIntro').textContent = p.aboutIntro || '';
  $('#aboutBackground').textContent = p.aboutBackground || '';
  $('#aboutApproach').textContent = p.approach || '';
  const stats = [
    { v: 30, s: '+', l: 'Technologies' }, { v: 32, s: '', l: 'Skills' },
    { v: 2, s: '+', l: 'Projects' }, { v: 2, s: '', l: 'Internships' }
  ];
  $('#statsRow').innerHTML = stats.map(s =>
    '<div class="stat"><b><span class="count" data-v="' + s.v + '">0</span>' + s.s + '</b><span>' + s.l + '</span></div>'
  ).join('');
  const cards = [
    ['Introduction', p.aboutIntro], ['Background', p.aboutBackground],
    ['Interests', 'Web and mobile development, backend systems, databases, cyber security and AI driven products.'],
    ['Philosophy', 'Understand the problem first, design the data and the API, then build in small verified steps.'],
    ['Problem Solving', 'Break big problems into small testable parts, verify each step with real output, then refine.'],
    ['Career Objectives', 'Grow as a full stack developer, ship real products for clients, and pursue a fully funded MS in Europe.']
  ];
  $('#aboutCards').innerHTML = cards.map((c, i) =>
    '<div class="about-card reveal rv-z" style="transition-delay:' + (i * 70) + 'ms"><h4>' + c[0] + '</h4><p>' + esc(c[1] || '') + '</p></div>'
  ).join('');
  $$('.toggle-btn').forEach(b => b.addEventListener('click', () => {
    $$('.toggle-btn').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    const formal = b.dataset.photo === 'formal';
    $('#aboutPhoto').src = formal ? 'assets/photo-formal.png' : 'assets/photo-traditional.jpg';
    $('#aboutPhotoCap').textContent = formal ? 'Formal' : 'Traditional';
  }));
}

let skillCat = 'All';
function renderTools() {
  const cats = ['All', ...new Set(DATA.skills.map(s => s.category))];
  $('#skillFilters').innerHTML = cats.map(c =>
    '<button type="button" class="filter-btn' + (c === skillCat ? ' active' : '') + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>'
  ).join('');
  $$('#skillFilters .filter-btn').forEach(b => b.addEventListener('click', () => { skillCat = b.dataset.cat; renderTools(); observeReveals(); }));
  const list = DATA.skills.filter(s => skillCat === 'All' || s.category === skillCat);
  $('#toolsGrid').innerHTML = list.map((s, i) => {
    const initials = s.name.replace(/[^A-Za-z+]/g, '').slice(0, 2).toUpperCase() || s.name.slice(0, 2);
    return '<div class="tool-card reveal rv-z" style="transition-delay:' + (i % 8 * 60) + 'ms">' +
      '<div class="tool-top"><div class="tool-badge" style="background:' + esc(s.color || '#ff7a1a') + '">' + esc(initials) + '</div>' +
      '<div><h4>' + esc(s.name) + '</h4><small>' + esc(s.category) + '</small></div></div>' +
      '<div class="bar"><i style="width:' + s.level + '%;background:' + esc(s.color || '#ff7a1a') + '"></i></div>' +
      '<div class="bar-row"><span>Proficiency</span><span>' + s.level + '%</span></div></div>';
  }).join('');
}

function renderServices() {
  $('#pkgGrid').innerHTML = DATA.packages.map((p, i) =>
    '<div class="pkg-card reveal rv-z' + (p.featured ? ' featured' : '') + '" style="transition-delay:' + (i * 100) + 'ms">' +
    (p.featured ? '<span class="pkg-tag">MOST POPULAR</span>' : '') +
    '<h3>' + esc(p.name) + '</h3><div class="pkg-price">PKR ' + Number(p.price).toLocaleString() + '<small> starting from</small></div>' +
    '<p class="blurb">' + esc(p.blurb) + '</p><ul>' + p.features.map(f => '<li>' + esc(f) + '</li>').join('') + '</ul>' +
    '<button type="button" class="btn btn-orange shine" data-pay="' + esc(p.name) + ' Package" data-amount="' + p.price + '">Book Now</button></div>'
  ).join('');
  $('#svcGrid').innerHTML = DATA.services.map((s, i) =>
    '<div class="svc-card reveal rv-z" style="transition-delay:' + (i % 4 * 80) + 'ms">' +
    '<div class="svc-icon" style="background:' + esc(s.hue || '#ff7a1a') + '22">' + esc(s.icon || '◆') + '</div>' +
    '<h4>' + esc(s.title) + '</h4><p>' + esc(s.description) + '</p>' +
    '<div class="svc-btns"><a class="btn btn-ghost sm" href="#book">Start a Project</a>' +
    '<button type="button" class="btn btn-orange sm" data-pay="' + esc(s.title) + '">Pay Advance</button></div></div>'
  ).join('');
  const opts = DATA.services.map(s => '<option>' + esc(s.title) + '</option>').join('') +
    DATA.packages.map(p => '<option>' + esc(p.name) + ' Package</option>').join('');
  $('#bookService').innerHTML = opts;
  $('#payService').innerHTML = opts;
  $$('[data-pay]').forEach(b => b.addEventListener('click', () => openPay(b.dataset.pay, b.dataset.amount)));
}

function renderProjects() {
  const arts = ['linear-gradient(135deg,#0a1024,#2740a8)', 'linear-gradient(135deg,#3a1c00,#ff7a1a)'];
  const icons = ['◆', '✦'];
  $('#projGrid').innerHTML = DATA.projects.map((p, i) =>
    '<div class="proj-card reveal ' + (i % 2 ? 'rv-r' : 'rv-l') + '"><div class="polaroid" style="transform:rotate(' + (i % 2 ? 1.6 : -1.6) + 'deg)">' +
    '<div class="proj-art" style="background:' + arts[i % 2] + '">' + icons[i % 2] + '</div>' +
    '<div class="proj-body"><h3>' + esc(p.title) + '</h3><p>' + esc(p.description || '') + '</p>' +
    '<div class="chips">' + String(p.tech || '').split(',').filter(Boolean).slice(0, 4).map(t => '<span>' + esc(t.trim()) + '</span>').join('') + '</div>' +
    '<div class="proj-btns">' +
    (p.liveUrl ? '<a class="btn btn-orange sm" href="' + esc(p.liveUrl) + '" target="_blank" rel="noopener">Live Demo</a>' : '') +
    (p.githubUrl ? '<a class="btn btn-dark sm" href="' + esc(p.githubUrl) + '" target="_blank" rel="noopener">GitHub</a>' : '') +
    '</div></div></div></div>'
  ).join('');
}

function renderProof() {
  $('#proofGrid').innerHTML = PROOF.map((c, i) =>
    '<div class="proof-card reveal rv-z" style="transition-delay:' + (i * 90) + 'ms"><span class="tag">' + c.tag + '</span><h4>' + c.t + '</h4><p>' + c.d + '</p></div>'
  ).join('');
  $('#timeline').innerHTML = (DATA.timeline || []).map(t =>
    '<div class="tl-item reveal"><h4>' + esc(t.title) + '</h4><small>' + esc(t.period || '') + '</small><p>' + esc(t.description || '') + '</p></div>'
  ).join('');
}

/* ---------- reveal + counters ---------- */
let revealIO = null;
function observeReveals() {
  if (!revealIO) {
    revealIO = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          e.target.querySelectorAll('.count').forEach(runCounter);
          if (e.target.classList.contains('count')) runCounter(e.target);
        } else if (e.boundingClientRect.top > window.innerHeight || e.boundingClientRect.bottom < 0) {
          e.target.classList.remove('in');
        }
      });
    }, { threshold: 0.12 });
  }
  $$('.reveal:not(.in)').forEach(el => revealIO.observe(el));
}
function runCounter(el) {
  if (el.dataset.done) return;
  el.dataset.done = '1';
  const target = Number(el.dataset.v || 0);
  const t0 = performance.now();
  const tick = t => {
    const p = Math.min(1, (t - t0) / 1200);
    el.textContent = Math.round(target * p);
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* ---------- booking ---------- */
function bindBooking() {
  $('#bookForm').addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const out = $('#bookStatus');
    out.className = 'form-status'; out.textContent = 'Sending...';
    try {
      const r = await api('/api/messages', {
        method: 'POST',
        body: JSON.stringify({ type: 'booking', name: f.get('name'), email: f.get('email'), service: f.get('service'), date: f.get('date'), message: f.get('message') })
      });
      out.className = 'form-status ok';
      out.textContent = r.emailStatus === 'delivered'
        ? 'Booking request bhej di gayi hai aur email bhi pohonch gayi hai. Jald jawab milega.'
        : 'Booking request save ho gayi hai. Email delivery pending hai, lekin request inbox mein mehfooz hai.';
      e.target.reset();
    } catch (err) {
      out.className = 'form-status err'; out.textContent = err.message;
    }
  });
  $('#statusBtn').addEventListener('click', async () => {
    const ref = $('#statusRef').value.trim();
    const out = $('#statusOut');
    if (!ref) { out.className = 'form-status err'; out.textContent = 'Pehle reference likho.'; return; }
    try {
      const o = await api('/api/orders?ref=' + encodeURIComponent(ref));
      out.className = 'form-status ok';
      out.textContent = o.ref + ': ' + o.status.replace(/_/g, ' ') + ' · PKR ' + o.amount + ' · ' + o.method;
    } catch (err) {
      out.className = 'form-status err'; out.textContent = err.message;
    }
  });
}

/* ---------- payments ---------- */
let payMethod = 'jazzcash';
let currentOrder = null;
function openPay(service, amount) {
  $('#payService').value = service || $('#payService').value;
  if (amount) $('#payAmount').value = amount;
  $('#payStep1').hidden = false; $('#payStep2').hidden = true; $('#payStep3').hidden = true;
  renderPayMethods();
  openModal('payModal');
}
function renderPayMethods() {
  const ps = DATA.paymentSettings || {};
  const names = { jazzcash: 'JazzCash', nayapay: 'NayaPay', easypaisa: 'Easypaisa' };
  $('#payMethods').innerHTML = Object.keys(names).map(k => {
    const m = ps[k] || {};
    return '<div class="pay-method' + (payMethod === k ? ' sel' : '') + (m.enabled ? '' : ' dis') + '" data-method="' + k + '">' +
      '<b>' + names[k] + '</b><span>' + (m.enabled ? esc(m.number) : 'Setup pending') + '</span></div>';
  }).join('');
  $$('#payMethods .pay-method').forEach(el => el.addEventListener('click', () => {
    if (el.classList.contains('dis')) return;
    payMethod = el.dataset.method; renderPayMethods();
  }));
}
function bindPayments() {
  $('#payCreate').addEventListener('click', async () => {
    const out = $('#payStatus1');
    try {
      const r = await api('/api/orders', {
        method: 'POST',
        body: JSON.stringify({ action: 'create', name: $('#payName').value, email: $('#payEmail').value, service: $('#payService').value, amount: Number($('#payAmount').value), method: payMethod })
      });
      currentOrder = r.order;
      $('#payRef').textContent = r.order.ref;
      $('#payTo').innerHTML = 'Send <b>PKR ' + r.order.amount + '</b> to:<br><b>' + esc(r.payTo.number) + '</b><br>Account title: <b>' + esc(r.payTo.title) + '</b><br>Reference: <b>' + r.order.ref + '</b>';
      $('#payStep1').hidden = true; $('#payStep2').hidden = false;
    } catch (err) { out.className = 'form-status err'; out.textContent = err.message; }
  });
  $('#paySubmitTxn').addEventListener('click', async () => {
    const out = $('#payStatus2');
    try {
      const r = await api('/api/orders', { method: 'POST', body: JSON.stringify({ action: 'submit', ref: currentOrder.ref, txnId: $('#payTxn').value }) });
      $('#payRef3').textContent = r.order.ref;
      $('#payStep2').hidden = true; $('#payStep3').hidden = false;
    } catch (err) { out.className = 'form-status err'; out.textContent = err.message; }
  });
}

/* ---------- modals ---------- */
function openModal(id) { $('#' + id).classList.add('open'); }
function closeModal(id) { $('#' + id).classList.remove('open'); }
function bindModals() {
  $$('[data-close]').forEach(b => b.addEventListener('click', () => closeModal(b.dataset.close)));
  $$('.modal').forEach(m => m.addEventListener('click', e => { if (e.target === m) m.classList.remove('open'); }));
}

/* ---------- chat ---------- */
const CHAT_RULES = [
  { k: ['skill', 'skills', 'maharat', 'tools', 'stack'], en: 'Muhammad Ibrar has 32 skills: Laravel, Django, React, Next.js, Flutter, MySQL, PostgreSQL, Docker and more. Scroll to MY TOOLS to see levels.', ur: 'Ibrar ke paas 32 skills hain: Laravel, Django, React, Next.js, Flutter, MySQL, PostgreSQL, Docker waghera. MY TOOLS section mein levels dekh sakte ho.' },
  { k: ['service', 'services', 'khadmat', 'kya banata', 'website ban'], en: 'Services: Full Stack Web Development, Backend, Database, PHP Laravel, Flutter Apps, Bug Fixing, API Development and Website Maintenance.', ur: 'Services ye hain: Full Stack Web Development, Backend, Database, PHP Laravel, Flutter Apps, Bug Fixing, API Development aur Website Maintenance.' },
  { k: ['price', 'pricing', 'cost', 'qeemat', 'kitne', 'package'], en: 'Packages start from PKR 15,000 (Basic), PKR 35,000 (Standard) and PKR 65,000 (Premium). Final price depends on project scope.', ur: 'Packages PKR 15,000 (Basic), PKR 35,000 (Standard) aur PKR 65,000 (Premium) se shuru hote hain. Final qeemat project par depend karti hai.' },
  { k: ['project', 'projects', 'portfolio', 'kaam'], en: 'Projects: Premium 3D Developer Portfolio (live) and LUXE-AURELIA Fashion E-Commerce platform.', ur: 'Projects: Premium 3D Developer Portfolio (live hai) aur LUXE-AURELIA Fashion E-Commerce platform.' },
  { k: ['contact', 'whatsapp', 'email', 'rabta', 'number'], en: 'WhatsApp: 03069789224. Email: mibraryounasali@gmail.com. You can also use the BOOK A PROJECT form.', ur: 'WhatsApp: 03069789224. Email: mibraryounasali@gmail.com. BOOK A PROJECT form se bhi rabta kar sakte ho.' },
  { k: ['pay', 'payment', 'jazzcash', 'nayapay', 'advance'], en: 'Pay Advance accepts JazzCash (03069789224, Younas Ali) and NayaPay (03064206482, Muhammad Ibrar). Easypaisa is setup pending.', ur: 'Pay Advance mein JazzCash (03069789224, Younas Ali) aur NayaPay (03064206482, Muhammad Ibrar) chalte hain. Easypaisa setup pending hai.' },
  { k: ['cv', 'resume'], en: 'Use the Download CV button in the hero section to get the PDF.', ur: 'Hero section mein Download CV button se PDF mil jayega.' },
  { k: ['education', 'university', 'cgpa', 'degree', 'parhai'], en: 'BSIT final year at Baba Guru Nanak University, CGPA 3.53 up to 6th semester, plus two CodeAlpha internships.', ur: 'BGNU se BSIT final year, CGPA 3.53 (6th semester tak), aur do CodeAlpha internships bhi hain.' }
];
function chatAnswer(q) {
  const text = q.toLowerCase();
  const urdu = /(kya|hai|hain|kitne|qeemat|rabta|chahiye|batao|kaam|parhai)/.test(text);
  for (const r of CHAT_RULES) {
    if (r.k.some(k => text.includes(k))) return urdu ? r.ur : r.en;
  }
  return urdu
    ? 'Is sawal ka jawab mere paas nahi hai. WhatsApp 03069789224 ya email mibraryounasali@gmail.com par rabta karo, Ibrar khud jawab dega.'
    : 'I do not have an answer for that yet. Please contact on WhatsApp 03069789224 or email mibraryounasali@gmail.com and Ibrar will reply himself.';
}
function chatAdd(text, who) {
  const d = document.createElement('div');
  d.className = 'chat-msg ' + who; d.textContent = text;
  $('#chatMsgs').appendChild(d);
  $('#chatMsgs').scrollTop = $('#chatMsgs').scrollHeight;
}
function bindChat() {
  $('#chatBtn').addEventListener('click', () => {
    $('#chatPanel').classList.toggle('open');
    if (!$('#chatMsgs').children.length) chatAdd('Assalam o Alaikum! Main Ibrar ka portfolio assistant hoon. Skills, services, price ya contact ke baare mein pooch sakte ho.', 'bot');
  });
  $('#chatClose').addEventListener('click', () => $('#chatPanel').classList.remove('open'));
  const send = q => { if (!q.trim()) return; chatAdd(q, 'me'); setTimeout(() => chatAdd(chatAnswer(q), 'bot'), 350); };
  $('#chatSend').addEventListener('click', () => { send($('#chatText').value); $('#chatText').value = ''; });
  $('#chatText').addEventListener('keydown', e => { if (e.key === 'Enter') { send(e.target.value); e.target.value = ''; } });
  $$('.chat-chips button').forEach(b => b.addEventListener('click', () => send(b.dataset.q)));
}

/* ---------- admin ---------- */
function bindAdmin() {
  $('#adminBtn').addEventListener('click', async () => {
    if (adminToken) { openDashboard(); return; }
    try {
      const s = await api('/api/admin?action=status');
      $('#adminHint').textContent = s.configured
        ? 'Only the portfolio owner can open the dashboard.'
        : 'Admin password is not set on the server yet. Set the ADMIN_PASSWORD environment variable in Vercel, then log in here.';
    } catch (e) { /* keep default hint */ }
    openModal('adminModal');
  });
  $('#adminLoginBtn').addEventListener('click', async () => {
    const out = $('#adminStatus');
    try {
      const r = await api('/api/admin', { method: 'POST', body: JSON.stringify({ action: 'login', password: $('#adminPassword').value }) });
      adminToken = r.token;
      localStorage.setItem('mip_admin_token', adminToken);
      closeModal('adminModal');
      openDashboard();
    } catch (err) { out.className = 'form-status err'; out.textContent = err.message; }
  });
  $('#dashClose').addEventListener('click', () => { $('#dashView').hidden = true; });
  $('#dashRefresh').addEventListener('click', loadDashboard);
  $$('.dash-tab').forEach(t => t.addEventListener('click', () => {
    $$('.dash-tab').forEach(x => x.classList.remove('active'));
    t.classList.add('active');
    ['analytics', 'inbox', 'payments', 'manage'].forEach(k => { $('#tab-' + k).hidden = k !== t.dataset.tab; });
  }));
  $('#testEmailBtn').addEventListener('click', async () => {
    $('#testEmailOut').textContent = 'Sending...';
    try {
      const r = await api('/api/messages', { method: 'POST', body: JSON.stringify({ type: 'contact', name: 'Dashboard Test', email: 'mibraryounasali@gmail.com', message: 'This is a test email from your portfolio dashboard. If you can read this in Gmail, email delivery works.' }) });
      $('#testEmailOut').textContent = r.emailStatus === 'delivered' ? 'Email delivered. Apni Gmail check karo.' : 'Message save ho gaya, lekin email delivery fail hai. WEB3FORMS_KEY set karo ya FormSubmit activate karo.';
      loadDashboard();
    } catch (err) { $('#testEmailOut').textContent = err.message; }
  });
  $('#savePaySettings').addEventListener('click', savePaySettings);
  $('#saveSkills').addEventListener('click', saveSkills);
}

async function openDashboard() {
  $('#dashView').hidden = false;
  await loadDashboard();
}

function barChart(series, keyA, keyB) {
  const max = Math.max(1, ...series.map(d => Math.max(d[keyA] || 0, keyB ? d[keyB] || 0 : 0)));
  const W = 520, H = 190, pad = 26, bw = (W - pad * 2) / series.length;
  let bars = '';
  series.forEach((d, i) => {
    const x = pad + i * bw;
    const hA = (d[keyA] || 0) / max * (H - 46);
    bars += '<rect x="' + (x + 2) + '" y="' + (H - 24 - hA) + '" width="' + (bw / 2 - 3) + '" height="' + hA + '" rx="3" fill="#ff7a1a"/>';
    if (keyB) {
      const hB = (d[keyB] || 0) / max * (H - 46);
      bars += '<rect x="' + (x + bw / 2) + '" y="' + (H - 24 - hB) + '" width="' + (bw / 2 - 3) + '" height="' + hB + '" rx="3" fill="#4f7cff"/>';
    }
    if (i % 2 === 0) bars += '<text x="' + (x + bw / 2) + '" y="' + (H - 8) + '" font-size="9" fill="#a7b0cf" text-anchor="middle">' + d.day.slice(5) + '</text>';
  });
  return '<svg viewBox="0 0 ' + W + ' ' + H + '">' + bars + '</svg>' +
    '<div class="legend"><span><i style="background:#ff7a1a"></i>' + keyA + '</span>' + (keyB ? '<span><i style="background:#4f7cff"></i>' + keyB + '</span>' : '') + '</div>';
}

function donut(data, colors) {
  const entries = Object.entries(data);
  const total = entries.reduce((s, [, v]) => s + (v.count || 0), 0);
  if (!total) return '<p class="dim">Abhi data nahi hai. Pehli payment aate hi graph ban jayega.</p>';
  let acc = 0;
  const R = 70, C = 2 * Math.PI * R;
  let segs = '';
  entries.forEach(([k, v], i) => {
    const frac = v.count / total;
    segs += '<circle cx="90" cy="90" r="' + R + '" fill="none" stroke="' + colors[i % colors.length] + '" stroke-width="26" stroke-dasharray="' + (frac * C) + ' ' + C + '" stroke-dashoffset="' + (-acc * C) + '" transform="rotate(-90 90 90)"/>';
    acc += frac;
  });
  const legend = entries.map(([k, v], i) => '<span><i style="background:' + colors[i % colors.length] + '"></i>' + esc(k.replace(/_/g, ' ')) + ': ' + v.count + ' (PKR ' + Number(v.amount || 0).toLocaleString() + ')</span>').join('');
  return '<svg viewBox="0 0 180 180" style="max-width:200px;margin:0 auto;display:block">' + segs + '<text x="90" y="96" text-anchor="middle" fill="#fff" font-size="22" font-weight="800">' + total + '</text></svg><div class="legend">' + legend + '</div>';
}

async function loadDashboard() {
  try {
    const d = await api('/api/admin?action=dashboard');
    const t = d.totals;
    $('#dashUnreadBadge').textContent = t.unread ? '(' + t.unread + ')' : '';
    $('#kpiRow').innerHTML = [
      [t.unread, 'Unread Messages'], [t.messages, 'Total Messages'], [t.awaitingVerification, 'Awaiting Verification'],
      ['PKR ' + Number(t.paidAmount).toLocaleString(), 'Paid Amount'], [t.orders, 'Total Orders']
    ].map(k => '<div class="kpi"><b>' + k[0] + '</b><span>' + k[1] + '</span></div>').join('');
    $('#chartSeries').innerHTML = barChart(d.series14d, 'messages', 'orders');
    $('#chartRevenue').innerHTML = barChart(d.series14d, 'revenue', null);
    $('#chartStatus').innerHTML = donut(d.paymentsByStatus, ['#34d399', '#fbbf24', '#4f7cff', '#a78bfa', '#f87171']);
    $('#chartMethod').innerHTML = donut(d.paymentsByMethod, ['#ff7a1a', '#4f7cff', '#34d399']);
    $('#emailStats').innerHTML = '<p>Delivered: <b>' + t.emailDelivered + '</b> · Failed: <b>' + t.emailFailed + '</b></p>' +
      (t.emailFailed ? '<p class="dim">Failed emails ke liye Inbox mein Resend dabao. Live email ke liye Vercel par WEB3FORMS_KEY set karna zaroori hai.</p>' : '');
    $('#activityList').innerHTML = d.activity.length
      ? d.activity.map(a => '<div class="act-item"><span><b>' + esc(a.text) + '</b><br><small>' + esc(a.detail) + '</small></span><small>' + esc(String(a.at).slice(0, 16).replace('T', ' ')) + '</small></div>').join('')
      : '<p class="dim">Abhi koi activity nahi hai.</p>';
    await loadInbox();
    await loadPaymentsAdmin();
    renderManage();
  } catch (err) {
    if (/login/i.test(err.message)) { adminToken = ''; localStorage.removeItem('mip_admin_token'); $('#dashView').hidden = true; openModal('adminModal'); }
  }
}

async function loadInbox() {
  const msgs = await api('/api/messages');
  $('#inboxList').innerHTML = msgs.length ? msgs.map(m =>
    '<div class="list-card' + (m.read ? '' : ' unread') + '"><b>' + esc(m.name) + '</b> <span class="badge">' + esc(m.type) + '</span> <span class="badge">email: ' + esc(m.emailStatus) + '</span>' +
    '<p>' + esc(m.email) + (m.service ? ' · ' + esc(m.service) : '') + (m.date ? ' · ' + esc(m.date) : '') + ' · ' + esc(String(m.createdAt).slice(0, 16).replace('T', ' ')) + '</p>' +
    '<p>' + esc(m.message) + '</p><div class="list-actions">' +
    '<button type="button" class="btn btn-ghost sm" data-act="read" data-id="' + m.id + '">' + (m.read ? 'Mark Unread' : 'Mark Read') + '</button>' +
    '<button type="button" class="btn btn-ghost sm" data-act="resend" data-id="' + m.id + '">Resend Email</button>' +
    '<button type="button" class="btn btn-ghost sm" data-act="del" data-id="' + m.id + '">Delete</button></div></div>'
  ).join('') : '<p class="dim">Inbox khali hai. Jab koi booking ya message aye ga to yahan nazar aye ga.</p>';
  $$('#inboxList [data-act]').forEach(b => b.addEventListener('click', async () => {
    const id = b.dataset.id;
    if (b.dataset.act === 'del') await api('/api/messages', { method: 'DELETE', body: JSON.stringify({ id }) });
    else if (b.dataset.act === 'resend') await api('/api/messages', { method: 'PATCH', body: JSON.stringify({ id, resend: true }) });
    else {
      const card = b.closest('.list-card');
      await api('/api/messages', { method: 'PATCH', body: JSON.stringify({ id, read: card.classList.contains('unread') }) });
    }
    loadDashboard();
  }));
}

async function loadPaymentsAdmin() {
  const orders = await api('/api/orders');
  $('#paymentsList').innerHTML = orders.length ? orders.map(o =>
    '<div class="list-card"><b>' + esc(o.ref) + '</b> <span class="badge ' + esc(o.status) + '">' + esc(o.status.replace(/_/g, ' ')) + '</span>' +
    '<p>' + esc(o.name) + ' (' + esc(o.email) + ') · ' + esc(o.service) + ' · PKR ' + Number(o.amount).toLocaleString() + ' · ' + esc(o.method) + (o.txnId ? ' · Txn: ' + esc(o.txnId) : '') + '</p>' +
    '<div class="list-actions">' +
    '<button type="button" class="btn btn-orange sm" data-st="paid" data-ref="' + o.ref + '">Mark Paid</button>' +
    '<button type="button" class="btn btn-ghost sm" data-st="under_review" data-ref="' + o.ref + '">Under Review</button>' +
    '<button type="button" class="btn btn-ghost sm" data-st="failed" data-ref="' + o.ref + '">Failed</button></div></div>'
  ).join('') : '<p class="dim">Abhi koi payment order nahi hai.</p>';
  $$('#paymentsList [data-st]').forEach(b => b.addEventListener('click', async () => {
    await api('/api/orders', { method: 'PATCH', body: JSON.stringify({ ref: b.dataset.ref, status: b.dataset.st }) });
    loadDashboard();
  }));
}

function renderManage() {
  const ps = DATA.paymentSettings || {};
  const names = { jazzcash: 'JazzCash', nayapay: 'NayaPay', easypaisa: 'Easypaisa' };
  $('#paySettingsForm').innerHTML = Object.keys(names).map(k => {
    const m = ps[k] || {};
    return '<div class="edit-row"><span>' + names[k] + '</span><span>' +
      '<label style="display:inline-flex;gap:6px;align-items:center;margin-right:10px"><input type="checkbox" id="ps-en-' + k + '"' + (m.enabled ? ' checked' : '') + '> Enabled</label>' +
      '<input type="text" id="ps-num-' + k + '" value="' + esc(m.number || '') + '" placeholder="Number"> ' +
      '<input type="text" id="ps-title-' + k + '" value="' + esc(m.title || '') + '" placeholder="Title"></span></div>';
  }).join('');
  $('#skillEditList').innerHTML = DATA.skills.map((s, i) =>
    '<div class="edit-row"><span>' + esc(s.name) + ' <small class="dim">(' + esc(s.category) + ')</small></span><input type="number" min="0" max="100" id="sk-' + i + '" value="' + s.level + '"></div>'
  ).join('');
}

async function savePaySettings() {
  const out = {};
  ['jazzcash', 'nayapay', 'easypaisa'].forEach(k => {
    out[k] = { enabled: $('#ps-en-' + k).checked, number: $('#ps-num-' + k).value.trim(), title: $('#ps-title-' + k).value.trim(), note: $('#ps-en-' + k).checked ? '' : 'Setup pending' };
  });
  await api('/api/portfolio', { method: 'PUT', body: JSON.stringify({ paymentSettings: out }) });
  $('#manageStatus').className = 'form-status ok'; $('#manageStatus').textContent = 'Payment settings save ho gayi hain.';
  DATA = await api('/api/portfolio'); renderPayMethods();
}

async function saveSkills() {
  const skills = DATA.skills.map((s, i) => Object.assign({}, s, { level: Math.max(0, Math.min(100, Number($('#sk-' + i).value) || 0)) }));
  await api('/api/portfolio', { method: 'PUT', body: JSON.stringify({ skills }) });
  $('#manageStatus').className = 'form-status ok'; $('#manageStatus').textContent = 'Skill levels save ho gaye hain.';
  DATA = await api('/api/portfolio'); renderTools(); observeReveals();
}

/* ---------- chrome ---------- */
function bindChrome() {
  $('#hamburger').addEventListener('click', () => $('#navLinks').classList.toggle('open'));
  $$('#navLinks a').forEach(a => a.addEventListener('click', () => $('#navLinks').classList.remove('open')));
  window.addEventListener('scroll', () => {
    const h = document.documentElement;
    const p = h.scrollTop / (h.scrollHeight - h.clientHeight || 1);
    $('#progressBar').style.width = (p * 100) + '%';
    $('#toTop').classList.toggle('show', h.scrollTop > 600);
  }, { passive: true });
  $('#toTop').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  window.addEventListener('mousemove', e => {
    const x = (e.clientX / window.innerWidth - .5) * 14, y = (e.clientY / window.innerHeight - .5) * 10;
    $('.orb1').style.transform = 'translate(' + x + 'px,' + y + 'px)';
    $('.orb2').style.transform = 'translate(' + (-x) + 'px,' + (-y) + 'px)';
  }, { passive: true });
}

async function init() {
  bindChrome(); bindModals(); bindBooking(); bindPayments(); bindChat(); bindAdmin();
  try {
    DATA = await api('/api/portfolio');
    renderMarquee(); renderBuild(); renderAbout(); renderTools(); renderServices(); renderProjects(); renderProof();
    renderPayMethods();
    observeReveals();
  } catch (err) {
    document.querySelector('.hero-tag').textContent = 'Portfolio data load nahi ho saka. Page refresh karo.';
  }
  setTimeout(() => $('#loader').classList.add('done'), 500);
}
document.addEventListener('DOMContentLoaded', init);
