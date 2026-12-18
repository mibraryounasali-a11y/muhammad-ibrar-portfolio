// POST  /api/orders { action:'create', name, email, service, amount, method }
// POST  /api/orders { action:'submit', ref, txnId }   -> awaiting_verification
// GET   /api/orders?ref=MI-XXXXXX                     -> public status check
// GET   /api/orders (admin)                           -> list all orders
// PATCH /api/orders (admin) { ref, status }           -> paid / under_review / failed ...
const { loadStore, saveStore, isAdmin, readBody, sendJson, getQuery, publicPaymentSettings, orderRef, sendOwnerEmail } = require('./_store');

const METHODS = ['jazzcash', 'nayapay', 'easypaisa'];

function publicOrder(o) {
  return { ref: o.ref, service: o.service, amount: o.amount, method: o.method, status: o.status, createdAt: o.createdAt };
}

module.exports = async (req, res) => {
  const store = loadStore();

  if (req.method === 'POST') {
    const body = await readBody(req);

    if (body.action === 'create') {
      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim();
      const service = String(body.service || '').trim();
      const amount = Number(body.amount);
      const method = String(body.method || '').toLowerCase();
      if (!name || !email || !service) return sendJson(res, 400, { error: 'Name, email and service are required.' });
      if (!Number.isFinite(amount) || amount < 100) return sendJson(res, 400, { error: 'Amount must be at least PKR 100.' });
      if (!METHODS.includes(method)) return sendJson(res, 400, { error: 'Invalid payment method.' });
      const settings = publicPaymentSettings(store);
      if (!settings[method].enabled) return sendJson(res, 400, { error: 'This payment method is not available yet (setup pending).' });
      const order = {
        ref: orderRef(), name, email, service, amount, method,
        status: 'pending', txnId: '', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
      };
      store.orders.push(order);
      saveStore();
      return sendJson(res, 201, { ok: true, order: publicOrder(order), payTo: settings[method] });
    }

    if (body.action === 'submit') {
      const order = store.orders.find(o => o.ref === String(body.ref || ''));
      if (!order) return sendJson(res, 404, { error: 'Order not found.' });
      const txnId = String(body.txnId || '').trim();
      if (!txnId) return sendJson(res, 400, { error: 'Transaction ID is required.' });
      order.txnId = txnId;
      order.status = 'awaiting_verification';
      order.updatedAt = new Date().toISOString();
      saveStore();
      await sendOwnerEmail(
        'Payment awaiting verification: ' + order.ref,
        'Order ' + order.ref + '\nService: ' + order.service + '\nAmount: PKR ' + order.amount + '\nMethod: ' + order.method + '\nTransaction ID: ' + txnId + '\nCustomer: ' + order.name + ' (' + order.email + ')\n\nVerify the payment in your app, then mark it Paid in the dashboard.',
        order.email
      );
      return sendJson(res, 200, { ok: true, order: publicOrder(order) });
    }

    return sendJson(res, 400, { error: 'Unknown action.' });
  }

  if (req.method === 'GET') {
    const ref = getQuery(req).get('ref');
    if (ref) {
      const order = store.orders.find(o => o.ref === ref);
      if (!order) return sendJson(res, 404, { error: 'Order not found.' });
      return sendJson(res, 200, publicOrder(order));
    }
    if (!isAdmin(req)) return sendJson(res, 401, { error: 'Admin login required.' });
    return sendJson(res, 200, store.orders.slice().reverse());
  }

  if (req.method === 'PATCH') {
    if (!isAdmin(req)) return sendJson(res, 401, { error: 'Admin login required.' });
    const body = await readBody(req);
    const order = store.orders.find(o => o.ref === String(body.ref || ''));
    if (!order) return sendJson(res, 404, { error: 'Order not found.' });
    const allowed = ['pending', 'awaiting_verification', 'paid', 'under_review', 'failed'];
    if (!allowed.includes(body.status)) return sendJson(res, 400, { error: 'Invalid status.' });
    order.status = body.status;
    order.updatedAt = new Date().toISOString();
    saveStore();
    if (body.status === 'paid') {
      await sendOwnerEmail('Payment confirmed: ' + order.ref, 'Order ' + order.ref + ' (PKR ' + order.amount + ', ' + order.method + ') is now marked Paid.', order.email);
    }
    return sendJson(res, 200, { ok: true, order: publicOrder(order) });
  }

  return sendJson(res, 405, { error: 'Method not allowed.' });
};
