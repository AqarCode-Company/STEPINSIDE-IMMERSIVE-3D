# Production deployment: Vercel + Neon PostgreSQL

The application is one Express service that serves the API and, when self-hosted,
the built React frontend. On Vercel the frontend is served from the CDN and only
`/api/*` reaches the serverless function in `api/[...route].ts`. Both paths run
the same `server/app.ts`, so there is one implementation of the API.

## Environment variables

Set these in Vercel → Project → Settings → Environment Variables (Production and
Preview). Never commit them.

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | Neon **pooled** connection string (`...-pooler...`). Used by the running app. |
| `DIRECT_URL` | yes | Neon **direct** connection string (same host without `-pooler`). Used by `prisma migrate`. |
| `APP_URL` | yes | Public origin, e.g. `https://stepinside.vercel.app`. Drives secure cookies, password-recovery links and the same-origin check on writes. |
| `BOOTSTRAP_OWNER_EMAIL` | optional | Creates the first owner account at startup when the database has no users. |
| `BOOTSTRAP_OWNER_PASSWORD` | optional | Password for that first owner (12+ chars, letters and numbers). |
| `BOOTSTRAP_OWNER_NAME` | optional | Display name for the first owner. |
| `SESSION_TTL_HOURS` | optional | Session lifetime, default `12`. |
| `TRUST_PROXY` | optional | Set `true` behind Vercel's proxy so client IPs are read correctly. |
| `RESEND_API_KEY` | optional | Transactional email (password recovery). Without it, messages are kept in an in-memory outbox and never delivered. |
| `RESEND_FROM` | optional | Sender, e.g. `StepInside <no-reply@stepinside.me>`; the domain must be verified in Resend. |

Without `BOOTSTRAP_OWNER_*`, the server prints a one-time setup token to the
function log on first start; open `/admin` and paste it to create the owner.

## First deployment

1. Create the database and copy both connection strings from the Neon console
   (Connect → Connection pooling for `DATABASE_URL`, the same dialog's direct
   host for `DIRECT_URL`).
2. Add the environment variables above.
3. Apply the schema once, from a machine that can reach Neon:

   ```bash
   DATABASE_URL=... DIRECT_URL=... bun run db:deploy   # prisma migrate deploy
   DATABASE_URL=... DIRECT_URL=... bun run db:seed     # public content only
   ```

   The seed loads site copy, solutions, industries, case studies, FAQs and the
   demo 3D asset records. It deliberately does not insert the sample leads,
   projects or quotations from the development JSON store.
4. Deploy. `bun run build` runs `prisma generate` before `vite build`, so the
   client for the Vercel runtime (`rhel-openssl-3.0.x`) is included.
5. Open `/admin`, create the owner account, then verify the flows in
   [the smoke test](#smoke-test).

## Smoke test after every deploy

```bash
BASE=https://your-deployment.vercel.app
curl -s $BASE/api/health                       # {"status":"ok"}
curl -s -o /dev/null -w '%{http_code}\n' $BASE/api/leads        # 401
curl -s $BASE/api/bootstrap | head -c 120      # public content, no CRM data
```

Then in the browser: sign in at `/admin`, open CRM, Projects, Quotations, 3D
Assets, CMS, Analytics and Team & Access, and confirm the public contact form
creates a lead that appears in the console.

## Local development

`.env.local` (gitignored) with the same variables runs the app against the same
database. Without `DATABASE_URL` the app falls back to the JSON store in
`data/stepinside-store.json`, which is single-process only and must never back a
production deployment. `bun run test` always uses the JSON store so the suite
never touches a real database.
