# Production Readiness Audit & Owner Go-Live Checklist

**Repository:** `AqarCode-Company/STEPINSIDE-IMMERSIVE-3D`  
**Branch audited:** `main`  
**Audit date:** 2026-12-13  
**Scope:** Tracked repository structure, application entry points, package scripts, Express routes, frontend admin wiring, current store, Prisma schema, and Integrations page.

> **Decision: Do not expose the current admin/API surface to the public internet as a production system yet.** The site can be run as a development/demo application, but there are critical security and persistence blockers below.

## Executive assessment

The repository is a single full-stack React + Express application. It has a substantial interactive frontend and a working local API shape, but several enterprise/production features are represented by UI, schema, or documentation rather than complete production integrations.

| Area | Current state | Production assessment |
|---|---|---|
| Frontend | React 19 + Vite + Three.js | Build/deploy path exists; needs release QA |
| Backend | Express API in root `server.ts` | Runs, but admin APIs are not authenticated |
| Admin | React route in the same SPA | UI role selector is not server-side RBAC |
| Persistence | JSON file read/write | Not suitable as durable multi-instance production storage |
| Database | Prisma PostgreSQL schema | Design-only until client, migrations, and runtime repository are added |
| 3D assets | Demo models and metadata endpoints | No production binary upload/storage pipeline |
| Commerce integrations | Embed snippets and written setup guidance | No vendor OAuth / webhook / catalog-sync implementation found |
| CI | No GitHub Actions workflow present in the audited tree | Add automated TypeScript validation/build checks |
| Deployment | Express serves Vite `dist/` in production | Use a persistent Bun-compatible service, not static-only hosting |

## Critical blockers

### P0 — Protect the backend and admin data

The current Express API has no authentication middleware or server-side authorization checks. The admin role is held in frontend state (`adminRole` in `AppContext`) and can be changed from the browser; that is not access control.

The following API families are currently exposed without a verified authorization layer:

- `GET /api/leads`, `PATCH /api/leads/:id`
- `GET /api/projects`, `POST /api/projects`, `PATCH /api/projects/:id`
- `GET /api/quotations`, `POST /api/quotations`, `PATCH /api/quotations/:id`
- `GET /api/models`, `POST /api/models`, `PATCH /api/models/:id`
- `PATCH /api/cms`
- `GET /api/analytics/summary`

Lead records contain names, emails, phone numbers, company and project details. Quotation and project records can expose commercially sensitive data. Do not rely on hiding the Admin route or on `robots.txt`.

**Required work:** implement a real login/session or token strategy, secure session cookies, server-side RBAC/permissions, and authorization tests for every protected route. Keep only intentionally public endpoints public (for example, validated lead submission and public published content). Consider moving the admin UI to a separately protected route or app after the API is secured.

### P0 — Replace the JSON file store with a real database

The active runtime uses `server/store.ts` to read and write `data/stepinside-store.json`. It is not using the Prisma schema. The JSON file is tracked in Git and currently contains sample leads, projects, a quotation, and test analytics events.

This is unsafe for durable production operations because:
- local filesystem persistence can be ephemeral on hosted/container platforms;
- multiple application instances do not share one consistent store;
- concurrent writes can overwrite one another;
- a malformed or unreadable store must fail closed and be restored from backup; it must never be silently replaced with demo data;
- deploys can accidentally ship sample CRM information into the live admin.

**Required work:** add `@prisma/client`, Prisma CLI/scripts, versioned migrations, a database-backed repository/service layer, a deliberate seed command, and managed PostgreSQL. Add automated backup/restore checks before storing real customer data.

### P0 — Decide the production runtime and dependency strategy

The production server serves the Vite `dist/` output through Express. Therefore the deployment must run the Bun/Express process and the API on the same origin (or deliberately configure a separate API origin and CORS/security policy).

The production `start` script now runs `bun server.ts` directly. The deployment image/service must therefore include the Bun runtime; a Node-only runtime is not compatible with this start command. The frontend `build` script runs Vite only and does not produce a standalone compiled Express bundle. Keep the runtime and build strategy explicit in the hosting configuration.

`bun run preview` is Vite's frontend preview server; it does not run the Express API and is not a full-stack production test.

### P1 — Complete real 3D asset and attachment storage

The current lead form submits an `attachmentName` string; it does not upload the underlying file. The current model API records metadata (format, size, polygon count, and status), not the GLB/glTF/USDZ binary itself.

**Required work:** add signed upload URLs, private object storage, file type/size validation, malware scanning where appropriate, processing status, CDN delivery, and access policies. Use S3-compatible storage such as AWS S3 or Cloudflare R2 only after selecting the deployment/retention model.

### P1 — Correct analytics consent behavior

The frontend `trackEvent` now sends events only when the visitor has explicitly accepted consent; `null` (no choice yet) and `declined` both stop browser-side tracking. This is a client behavior guard, not proof that the public analytics endpoint can independently verify consent. Add automated tests for all three consent states and confirm the applicable privacy policy before launch.

### P1 — Remove demo data before production

The checked-in JSON store contains clearly labelled sample lead/project/quotation records and a set of manually generated analytics events. Keep demo fixtures in an explicit development/test seed, but do not initialize the live production database with them. Establish a separate production seed containing only required public CMS/catalog content.

### P1 — Add operational controls

Before accepting real users, add:
- API rate limiting and request size limits appropriate to each route;
- a maintained security-header policy (including CSP/HSTS once the domain and embedding rules are known);
- structured logs with request IDs and sensitive-field redaction;
- error monitoring and uptime/health checks;
- database backups, retention policy, and restore drills;
- dependency/security update checks and a vulnerability response process.

The current server has a small set of basic headers and a global JSON body limit, but those do not replace the controls above.

## Build-artifact and dead-file review

### Safe findings

- No tracked `dist/`, `build/`, `node_modules/`, `coverage/`, or common framework cache output was present in the audited tree.
- `.gitignore` already excludes `node_modules/`, `build/`, `dist/`, `coverage/`, `.DS_Store`, logs, and real `.env*` files while allowing `.env.example`.
- `bun.lock` is the package-manager lockfile and should be retained.
- `src/assets/images/` is application imagery, not build output.
- `data/stepinside-store.json` is currently the active runtime data file. Do **not** delete it as cleanup until the backend is migrated.
- `vite.config.ts` contains a custom build copy step for `src/assets`; its comment explains that production root-relative asset paths depend on it. Do not remove this without first changing and testing those asset URLs.

### Items to investigate, not blindly delete

- `metadata.json` and `public/assets/aistudio/` appear related to the Google AI Studio project environment. Retain them if that is still a supported deployment/export target; otherwise confirm their purpose and references before removal.
- `@google/genai` and the `GEMINI_API_KEY` sample are present in package/configuration, but no `GoogleGenAI` client usage was found in the application source search. Either implement and document the AI feature or remove the unused dependency/configuration in a dedicated change.
- The current `data/stepinside-store.json` should be replaced by a deliberate seed strategy, not treated as a disposable build file.

**Cleanup result:** no clearly safe tracked build-artifact deletion was identified. Deleting source, data, or public assets on filename alone would risk breaking the application.

## Integration matrix for the owner

| Integration | Why the application needs it | Current state | Owner decision / next action |
|---|---|---|---|
| Bun-compatible hosting | Runs Express APIs and serves the built React app | Express production branch exists | Choose one persistent Bun-compatible service. Render, Railway, Fly.io, or Google Cloud Run are possible options; validate the final runtime and volume strategy |
| PostgreSQL | Durable leads, projects, quotations, users, CMS and asset metadata | Prisma schema only; not wired to runtime | Provision managed PostgreSQL, add `DATABASE_URL`, migrations, and Prisma-backed repositories |
| Authentication / RBAC | Protects admin users, CRM and CMS mutations | Not implemented on the server | Choose managed auth or implement secure server sessions/JWT; define Owner, Admin, Sales, Project, Content and Media permissions |
| Object storage + CDN | Stores GLB, glTF, USDZ, textures, thumbnails and inquiry attachments | Not implemented | Choose S3 or R2, private bucket policies, signed uploads and public/private delivery rules |
| Transactional email | Sends inquiry notifications, confirmations and password/security emails | Not implemented | Choose Resend, Amazon SES, or an SMTP provider; verify sending domain and SPF/DKIM/DMARC |
| Error monitoring | Captures frontend/backend exceptions and deployment regressions | Not present in the inspected runtime | Choose Sentry or an equivalent; configure release/environment tagging and remove PII from events |
| DNS / TLS / CDN | Production domain, HTTPS, caching and asset delivery | Domain is hard-coded in SEO files; deployment not configured | Confirm the owner-controlled domain, DNS zone, TLS, canonical URL, CDN and redirects |
| Redis + background jobs | Heavy 3D conversion/compression and asynchronous processing | Mentioned in architecture research only | Optional for MVP; add Redis/BullMQ only when background processing is implemented |
| Salla | Merchant/product catalogue integration | Embed/how-to content only in the Integrations page | Implement an actual Salla app/API authorization, product mapping, webhooks and install lifecycle before selling it as an integrated connector |
| Shopify | Product page/viewer integration | Embed/how-to content only | Build and test an approved Shopify app/API integration if catalogue sync is required; otherwise describe it as manual embed support |
| WooCommerce | WordPress store integration | Embed/how-to content only | Build plugin/API authentication and product sync only when commercially required |
| Google Gemini | Potential AI-assisted image-to-3D workflow | Package/env placeholder only; no client usage found | Keep out of launch scope until a real server-side use case, quotas, validation and cost limits exist |
| Payments | Online subscription/checkout | No checkout/payment flow identified; pricing and quotations are present | Not required for a lead-generation/quotation MVP. Add Stripe or a regional payment provider only when online payments are part of the business model |

Do not publish a provider's “integration” logo as a working connector until the real authorization/data flow has passed end-to-end tests.

## Recommended first deployment shape

For the first controlled release, keep one application service:

1. Build the React frontend.
2. Run the Express server as a long-lived Bun process.
3. Serve frontend files and API from the same HTTPS origin.
4. Store all business data in managed PostgreSQL.
5. Store uploaded binary assets in private object storage and serve approved public assets through a CDN.
6. Restrict all admin endpoints through server-side authentication and authorization.
7. Add monitoring, backups, and a rollback procedure.

Do not deploy this as a static-only site while relying on the current Express endpoints. Do not treat a container's writable filesystem as the database.

## Owner go-live checklist

- [ ] Confirm the legal business identity, production domain, and approved brand assets.
- [ ] Choose the hosting provider and Bun runtime.
- [ ] Provision PostgreSQL and run the first reviewed migration.
- [ ] Implement admin login, server-side RBAC, session expiry and account recovery.
- [ ] Verify that an unauthenticated user cannot read or mutate CRM, project, quotation, CMS, or analytics data.
- [ ] Remove demo CRM records and test analytics from production seed data.
- [ ] Implement object storage and actual upload flows for 3D models and attachments.
- [ ] Configure transactional email and verify domain DNS records.
- [ ] Configure all deployment secrets in the host's secret manager.
- [x] Update browser tracking to require explicit acceptance.
- [ ] Add automated consent-state tests and review the public analytics ingestion endpoint.
- [ ] Add rate limits, monitoring, logs, backups and restore procedure.
- [ ] Run lint, production build, API tests, end-to-end smoke tests, accessibility checks and mobile/AR device tests.
- [ ] Verify canonical URLs, sitemap, robots, privacy policy and cookie behavior on the production domain.
- [ ] Test rollback to the previous known-good release.

### Minimum secret inventory after implementation

Only configure a variable after its integration has been implemented and reviewed. Expected examples include:

- `DATABASE_URL` — PostgreSQL connection string.
- `AUTH_SECRET` (or the selected identity provider's server credentials) — session/JWT security.
- `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` — object storage, if using S3-compatible storage.
- `RESEND_API_KEY` (or SMTP/SES credentials) — transactional email.
- `APP_URL` — canonical application URL, if used by callbacks/links.
- `GEMINI_API_KEY` — only if the Gemini integration is actually implemented.

Never commit real values. Store them in the deployment provider's secret manager and rotate any credential that has ever been committed.
