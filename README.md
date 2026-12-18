# Muhammad Ibrar Portfolio (Video Style)

Bold editorial developer portfolio: static frontend in `public/`, Vercel
serverless API in `api/`. No build step, no runtime dependencies.

## Structure

- `public/index.html`, `public/styles.css`, `public/app.js` - the site
- `public/assets/` - photos and CV PDF
- `api/portfolio.js` - GET portfolio data, PUT admin updates
- `api/messages.js` - booking/contact messages + owner email
- `api/orders.js` - Pay Advance orders (create, submit txn, status, admin)
- `api/admin.js` - admin login (env password) + analytics dashboard stats
- `api/_store.js` - shared store/auth/email helpers
- `data.json` - seed data (profile, 32 skills, 8 services, 2 projects, payment settings)
- `test/` - local server + API and render tests (`npm test`)

## Environment variables (set in Vercel)

- `ADMIN_PASSWORD` (required): the owner's admin password. Admin login is
  refused until this is set, so nobody else can claim the dashboard.
- `SESSION_SECRET` (optional): token signing secret. Falls back to ADMIN_PASSWORD.
- `WEB3FORMS_KEY` (recommended): free key from web3forms.com so booking
  emails are delivered reliably. Without it, the API falls back to
  FormSubmit, which needs a one-time activation click in the owner's Gmail.

## Storage note

Runtime data (messages, orders, admin edits) is stored in a JSON file under
`/tmp`. It persists while a serverless instance stays warm and resets on
cold start or redeploy. Seed content always comes from `data.json`. For
permanent storage, attach a database later (e.g. Vercel Postgres / Neon)
and swap the store functions in `api/_store.js`.

## Local run

```bash
npm test          # API + render tests
npm run dev       # http://localhost:4173
ADMIN_PASSWORD=yourpass npm run dev   # with admin enabled
```

## Deploy

1. Push this folder to GitHub as `muhammad-ibrar-portfolio`.
2. Import the repo in Vercel (Framework preset: Other, no build command).
3. Add the environment variables above, then deploy.
