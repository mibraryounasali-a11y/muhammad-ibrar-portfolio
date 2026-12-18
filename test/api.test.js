// API tests: invoke the serverless handlers with mock req/res.
// Uses a throwaway store file so real data is untouched.
process.env.MIP_STORE_FILE = '/tmp/mip-test-store.json';
try { require('fs').unlinkSync(process.env.MIP_STORE_FILE); } catch (e) {}

const portfolio = require('../api/portfolio');
const messages = require('../api/messages');
const orders = require('../api/orders');
const admin = require('../api/admin');

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (extra ? '  -> ' + extra : '')); }
}

function mockRes() {
  return {
    statusCode: 0, headers: {}, body: '',
    setHeader(k, v) { this.headers[k] = v; },
    end(b) { this.body = b || ''; try { this.json = JSON.parse(this.body); } catch (e) { this.json = null; } }
  };
}
function mockReq(method, url, body, headers) {
  const req = { method, url, headers: headers || {}, body: body || {} };
  req[Symbol.asyncIterator] = async function* () {};
  return req;
}

(async () => {
  // 1. portfolio data
  let res = mockRes();
  await portfolio(mockReq('GET', '/api/portfolio'), res);
  check('portfolio returns 200', res.statusCode === 200, res.statusCode);
  check('portfolio has 32 skills', res.json.skills.length === 32, res.json.skills.length);
  check('portfolio has 8 services', res.json.services.length === 8, res.json.services.length);
  check('portfolio has 2 projects', res.json.projects.length === 2, res.json.projects.length);
  check('jazzcash enabled with number', res.json.paymentSettings.jazzcash.enabled === true && res.json.paymentSettings.jazzcash.number === '03069789224');
  check('nayapay enabled', res.json.paymentSettings.nayapay.enabled === true && res.json.paymentSettings.nayapay.number === '03064206482');
  check('easypaisa disabled setup pending', res.json.paymentSettings.easypaisa.enabled === false);

  // 2. admin status without env
  delete process.env.ADMIN_PASSWORD;
  res = mockRes();
  await admin(mockReq('GET', '/api/admin?action=status'), res);
  check('admin status configured=false without env', res.json.configured === false, JSON.stringify(res.json));

  res = mockRes();
  await admin(mockReq('POST', '/api/admin', { action: 'login', password: 'whatever' }), res);
  check('admin login refused without env (503)', res.statusCode === 503, res.statusCode);

  // 3. orders flow
  res = mockRes();
  await orders(mockReq('POST', '/api/orders', { action: 'create', name: 'Test Client', email: 'client@example.com', service: 'Full Stack Web Development', amount: 5000, method: 'jazzcash' }), res);
  check('create order 201', res.statusCode === 201, res.statusCode + ' ' + res.body);
  const ref = res.json.order.ref;
  check('order ref format MI-XXXXXX', /^MI-[A-Z0-9]{6}$/.test(ref), ref);
  check('order starts pending', res.json.order.status === 'pending');
  check('payTo shows jazzcash number + title', res.json.payTo.number === '03069789224' && res.json.payTo.title === 'Younas Ali');

  res = mockRes();
  await orders(mockReq('POST', '/api/orders', { action: 'create', name: 'X', email: 'x@x.com', service: 'S', amount: 1000, method: 'easypaisa' }), res);
  check('easypaisa order rejected (setup pending)', res.statusCode === 400, res.statusCode);

  res = mockRes();
  await orders(mockReq('POST', '/api/orders', { action: 'submit', ref, txnId: 'TXN123456' }), res);
  check('submit txn -> awaiting_verification', res.statusCode === 200 && res.json.order.status === 'awaiting_verification', res.body);

  res = mockRes();
  await orders(mockReq('GET', '/api/orders?ref=' + ref), res);
  check('public status check works', res.statusCode === 200 && res.json.status === 'awaiting_verification', res.body);

  // 4. message POST saves (email may fail in sandbox: no key; saved state must hold)
  res = mockRes();
  await messages(mockReq('POST', '/api/messages', { type: 'booking', name: 'Test Visitor', email: 'v@example.com', service: 'Flutter App Development', date: '2026-12-20', message: 'Mujhe ek app chahiye.' }), res);
  check('message POST 201 saved', res.statusCode === 201 && res.json.ok === true, res.statusCode + ' ' + res.body);
  check('message emailStatus is honest state', ['delivered', 'failed'].includes(res.json.emailStatus), res.json.emailStatus);
  const msgId = res.json.id;

  res = mockRes();
  await messages(mockReq('GET', '/api/messages'), res);
  check('inbox blocked without admin (401)', res.statusCode === 401, res.statusCode);

  // 5. admin login with env set
  process.env.ADMIN_PASSWORD = 'test-admin-pass';
  res = mockRes();
  await admin(mockReq('POST', '/api/admin', { action: 'login', password: 'wrong' }), res);
  check('wrong password rejected (401)', res.statusCode === 401, res.statusCode);

  res = mockRes();
  await admin(mockReq('POST', '/api/admin', { action: 'login', password: 'test-admin-pass' }), res);
  check('login works with ADMIN_PASSWORD env', res.statusCode === 200 && !!res.json.token, res.body);
  const auth = { authorization: 'Bearer ' + res.json.token };

  // 6. dashboard stats
  res = mockRes();
  await admin(mockReq('GET', '/api/admin?action=dashboard', {}, auth), res);
  check('dashboard 200 for admin', res.statusCode === 200, res.statusCode);
  check('dashboard totals count message + order', res.json.totals.messages >= 1 && res.json.totals.orders >= 1, JSON.stringify(res.json.totals));
  check('dashboard awaitingVerification = 1', res.json.totals.awaitingVerification === 1, res.json.totals.awaitingVerification);
  check('dashboard 14-day series present', Array.isArray(res.json.series14d) && res.json.series14d.length === 14);
  check('dashboard payments by method has jazzcash', !!(res.json.paymentsByMethod.jazzcash && res.json.paymentsByMethod.jazzcash.count === 1));

  // 7. mark paid, revenue updates
  res = mockRes();
  await orders(mockReq('PATCH', '/api/orders', { ref, status: 'paid' }, auth), res);
  check('admin marks order paid', res.statusCode === 200 && res.json.order.status === 'paid', res.body);

  res = mockRes();
  await admin(mockReq('GET', '/api/admin?action=dashboard', {}, auth), res);
  check('dashboard paidAmount = 5000 after paid', res.json.totals.paidAmount === 5000, res.json.totals.paidAmount);

  // 8. inbox read + portfolio update
  res = mockRes();
  await messages(mockReq('GET', '/api/messages', {}, auth), res);
  check('admin inbox lists saved message', res.statusCode === 200 && res.json.some(m => m.id === msgId), res.body.slice(0, 120));

  res = mockRes();
  await portfolio(mockReq('PUT', '/api/portfolio', { paymentSettings: { jazzcash: { enabled: true, number: '03069789224', title: 'Younas Ali' }, nayapay: { enabled: true, number: '03064206482', title: 'Muhammad Ibrar' }, easypaisa: { enabled: false, number: '', title: '', note: 'Setup pending' } } }, auth), res);
  check('admin can update payment settings', res.statusCode === 200, res.body);

  console.log('\nAPI tests: ' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('TEST CRASH', e); process.exit(1); });
