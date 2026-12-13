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
| `RESEND_API_KEY` | optional | Transactional email: lead notifications and password recovery. Without it, messages are kept in an in-memory outbox and never delivered. |
| `RESEND_FROM` | optional | Sender. Currently Resend's test sender, `StepInside <onboarding@resend.dev>`. |
| `LEAD_NOTIFICATION_EMAIL` | optional | Where new-lead emails go; defaults to the console owner address. |
| `AWS_ACCESS_KEY_ID` | yes (uploads) | Neon Object Storage branch credential. |
| `AWS_SECRET_ACCESS_KEY` | yes (uploads) | Neon Object Storage secret. |
| `AWS_ENDPOINT_URL_S3` | yes (uploads) | Branch storage endpoint, e.g. `https://<branch>.storage.<region>.aws.neon.tech`. |
| `AWS_REGION` | yes (uploads) | Storage region. |
| `S3_BUCKET` | optional | Bucket name, default `uploads`. |
| `NEON_AUTH_BASE_URL` | yes (SSO) | Neon Auth base URL, e.g. `https://<branch>.neonauth.<region>.aws.neon.tech/neondb/auth`. |
| `NEON_AUTH_JWKS_URL` | yes (SSO) | Neon Auth JWKS endpoint used to verify session JWTs. |

`neon deploy` writes the storage and auth variables into `.env.local` locally and
prints the same set that has to be pasted into Vercel.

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

## Neon services used

| Service | What it does here |
|---|---|
| Postgres | All CRM data (leads, projects, quotations, accounts, sessions, audit). |
| Object Storage | Private `uploads` bucket for GLB/glTF/USDZ binaries, textures and thumbnails. The browser uploads straight to the bucket through a presigned PUT; the API verifies the object and records its key. Downloads use short-lived presigned GETs. Nothing is public. |
| Neon Auth | Identity provider for console users: sign-up, sign-in, sessions and 15-minute EdDSA session JWTs. The API accepts a `Authorization: Bearer <jwt>` in place of a console cookie, but the role and permissions still come from this application's `User` row, so Neon Auth never grants access by itself and an unverified email is refused. |
| Data API | Not used. It exposes SQL over HTTP to browsers; every read here goes through the permission-checked API instead, so enabling it would widen the attack surface without adding a capability. |

## 3D asset upload flow

1. `POST /api/uploads/presign` (needs `models:write`) validates content type and
   size and returns a presigned PUT valid for 10 minutes.
2. The browser PUTs the file straight to object storage.
3. `POST /api/uploads/complete` checks the object exists, reads its real size and
   creates the asset row with `objectKey`, status `REVIEW`.
4. `GET /api/uploads/link?key=...` (needs `models:read`) returns a presigned GET
   valid for 15 minutes.

## Monitoring and backups

**Health probe.** `GET /api/health` runs a real query against Postgres and
reports whether object storage is configured, returning 503 when the database is
unreachable. Point an uptime checker at it; Vercel also records every function
invocation with its status, duration and the `X-Request-Id` the API puts on each
response, so a failing request in the browser can be traced in the logs.

**Error visibility.** Unhandled API errors return a JSON body with the request
id and log one line with the method, path, request id and message. No stack
trace or secret is returned to the browser in production.

**Backups.** `GET /api/cron/backup` writes a JSON snapshot of the business
tables (accounts with password hashes redacted, leads, projects, quotations, 3D
assets, audit log) into the `uploads` bucket under `backups/<date>/`. Vercel Cron
calls it daily at 03:00 UTC; the route only answers to
`Authorization: Bearer $CRON_SECRET` and returns 503 when `CRON_SECRET` is unset,
so it can never be an open endpoint. Set `CRON_SECRET` in the project's
environment variables.

A manual snapshot is available to owners at `POST /api/admin/backup`, which
returns the object key and a one-hour download link.

**Restore.** The snapshot is plain JSON per table. To restore, read the object
from the bucket and insert the rows with `prisma db seed`-style scripts or the
Prisma client; Neon's own point-in-time restore is the faster path for a whole
branch (Console → branch → Restore), and `neon branches create --parent
production` gives an instant copy to inspect before restoring.

## Store connectors

`POST /api/webhooks/:platform/:store` receives Salla, Shopify and WooCommerce
webhooks. Each connected store is a row in `Integration` with its own webhook
secret; the raw request body is verified before anything is written
(base64 HMAC-SHA256 in `X-Shopify-Hmac-Sha256` and `X-WC-Webhook-Signature`, hex
HMAC-SHA256 in `X-Salla-Signature`). A bad signature gets 401 and is recorded as
`REJECTED`; a valid one is stored as `IntegrationEvent` and, for order topics,
becomes a lead in the CRM with the store as its source.

Owners connect a store from the console or with
`POST /api/integrations` (platform, label, store domain, webhook secret).
`GET /api/embeds/:slug` returns the embed snippet for a product page.

What still needs the merchant: installing the app in the store (Salla app review,
a Shopify custom app token, or WooCommerce → Settings → Advanced → Webhooks
pointing at this endpoint) and registering the webhook secret. Until that is done
on a real store, the receiving and mapping half is what this application owns,
and it is tested with generated signatures rather than live traffic.

## Email

Two messages are wired: a new-inquiry notification to `LEAD_NOTIFICATION_EMAIL`
whenever the public contact form is submitted, and the password-recovery link.
Both are best-effort - a mail failure is logged and never fails the visitor's
submission or the recovery request.

The deployment currently sends from Resend's test sender
(`onboarding@resend.dev`) in test mode. Resend only delivers test-mode mail to
the address that owns the account, so both messages are proven against
`aqarcodecompany@gmail.com`. Confirmed by the provider: message
`01a26d92-faf1-72ca-8c7b-af1e52411824` (new inquiry) and
`01a26d92-fcec-7588-9459-623007b3b0f1` (password reset) both report `delivered`.

**One-line switch at launch:** verify a domain in Resend, then set
`RESEND_FROM="StepInside <no-reply@your-domain>"` and redeploy. Nothing else
changes - recipients stop being limited to the account owner at that point.
