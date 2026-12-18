// GET  /api/portfolio           -> public portfolio data
// PUT  /api/portfolio (admin)   -> update profile/skills/services/projects/paymentSettings
const { loadStore, saveStore, isAdmin, readBody, sendJson, publicPaymentSettings } = require('./_store');

const PACKAGES = [
  { name: 'Basic', price: 15000, blurb: 'Landing page ya choti website ke liye perfect start.', features: ['1 page responsive website', 'Contact form + WhatsApp button', 'Basic SEO setup', '1 revision round', 'Delivery: 5-7 din'] },
  { name: 'Standard', price: 35000, blurb: 'Business website ya web app ke liye sab se popular.', features: ['5-8 pages / web app', 'Admin panel + database', 'Payment integration (manual/gateway)', '2 revision rounds', 'Delivery: 10-14 din'], featured: true },
  { name: 'Premium', price: 65000, blurb: 'E-commerce ya complete product ke liye.', features: ['Full e-commerce / SaaS features', 'Payments + orders + dashboard', 'AI chatbot option', 'Priority support 30 din', 'Delivery: 3-4 haftay'] }
];

module.exports = async (req, res) => {
  const store = loadStore();
  if (req.method === 'GET') {
    return sendJson(res, 200, {
      profile: store.profile,
      skills: store.skills,
      services: store.services,
      projects: store.projects,
      timeline: store.timeline,
      packages: PACKAGES,
      paymentSettings: publicPaymentSettings(store)
    });
  }
  if (req.method === 'PUT') {
    if (!isAdmin(req)) return sendJson(res, 401, { error: 'Admin login required.' });
    const body = await readBody(req);
    for (const key of ['profile', 'skills', 'services', 'projects', 'timeline', 'paymentSettings']) {
      if (body[key] !== undefined) store[key] = body[key];
    }
    saveStore();
    return sendJson(res, 200, { ok: true });
  }
  return sendJson(res, 405, { error: 'Method not allowed.' });
};
