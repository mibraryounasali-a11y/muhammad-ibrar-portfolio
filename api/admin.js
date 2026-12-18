// GET  /api/admin?action=status     -> { configured }
// POST /api/admin { action:'login', password } -> { token }
// GET  /api/admin?action=dashboard  (admin) -> analytics stats from the store
const { loadStore, adminConfigured, makeToken, checkPassword, isAdmin, readBody, sendJson, getQuery } = require('./_store');

function dayKey(iso) { return String(iso || '').slice(0, 10); }

function last14Days() {
  const days = [];
  const now = new Date();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

function dashboard(store) {
  const days = last14Days();
  const series = days.map(day => ({
    day,
    messages: store.messages.filter(m => dayKey(m.createdAt) === day).length,
    orders: store.orders.filter(o => dayKey(o.createdAt) === day).length,
    revenue: store.orders.filter(o => o.status === 'paid' && dayKey(o.updatedAt || o.createdAt) === day).reduce((s, o) => s + Number(o.amount || 0), 0)
  }));
  const byStatus = {};
  const byMethod = {};
  for (const o of store.orders) {
    byStatus[o.status] = byStatus[o.status] || { count: 0, amount: 0 };
    byStatus[o.status].count++;
    byStatus[o.status].amount += Number(o.amount || 0);
    byMethod[o.method] = byMethod[o.method] || { count: 0, amount: 0, paidAmount: 0 };
    byMethod[o.method].count++;
    byMethod[o.method].amount += Number(o.amount || 0);
    if (o.status === 'paid') byMethod[o.method].paidAmount += Number(o.amount || 0);
  }
  const activity = [
    ...store.messages.map(m => ({ kind: 'message', at: m.createdAt, text: 'Message from ' + m.name, detail: (m.message || '').slice(0, 80) })),
    ...store.orders.map(o => ({ kind: 'order', at: o.updatedAt || o.createdAt, text: 'Order ' + o.ref + ' ' + o.status.replace(/_/g, ' '), detail: 'PKR ' + o.amount + ' via ' + o.method }))
  ].sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 12);

  return {
    totals: {
      messages: store.messages.length,
      unread: store.messages.filter(m => !m.read).length,
      orders: store.orders.length,
      awaitingVerification: store.orders.filter(o => o.status === 'awaiting_verification').length,
      paidAmount: store.orders.filter(o => o.status === 'paid').reduce((s, o) => s + Number(o.amount || 0), 0),
      emailDelivered: store.messages.filter(m => m.emailStatus === 'delivered').length,
      emailFailed: store.messages.filter(m => m.emailStatus === 'failed').length
    },
    series14d: series,
    paymentsByStatus: byStatus,
    paymentsByMethod: byMethod,
    recentMessages: store.messages.slice().reverse().slice(0, 5),
    recentOrders: store.orders.slice().reverse().slice(0, 5),
    activity
  };
}

module.exports = async (req, res) => {
  const action = getQuery(req).get('action');

  if (req.method === 'GET' && action === 'status') {
    return sendJson(res, 200, { configured: adminConfigured() });
  }

  if (req.method === 'POST') {
    const body = await readBody(req);
    if (body.action === 'login') {
      if (!adminConfigured()) return sendJson(res, 503, { error: 'Admin password is not set on the server yet (ADMIN_PASSWORD env missing).' });
      if (!checkPassword(body.password)) return sendJson(res, 401, { error: 'Wrong password.' });
      return sendJson(res, 200, { ok: true, token: makeToken() });
    }
    return sendJson(res, 400, { error: 'Unknown action.' });
  }

  if (req.method === 'GET' && action === 'dashboard') {
    if (!isAdmin(req)) return sendJson(res, 401, { error: 'Admin login required.' });
    return sendJson(res, 200, dashboard(loadStore()));
  }

  return sendJson(res, 404, { error: 'Unknown admin action.' });
};
