# QA record — production deployment

Target: https://stepinside-platform.vercel.app (main @ d065f11)
Date: 2026-12-13

## Public surface

| Check | Result |
|---|---|
| `/`, `/solutions`, `/studio`, `/catalog`, `/pricing`, `/integrations`, `/industries`, `/case-studies`, `/about`, `/contact`, `/legal`, `/admin` | 200 |
| `/api/bootstrap` serves published content from Postgres | pass |
| `/api/leads`, `/api/models`, `/api/analytics/summary`, `/api/uploads/*` without a session | 401 |
| `/api/health` | 200 with `database: ok`, `storage: ok` |
| Consent bar renders, fits on a 390 px viewport | pass |
| Analytics events only sent after accepting analytics | pass (unchanged behaviour, guarded in `AppContext.trackEvent`) |

## Console (signed in as the owner)

| Check | Result |
|---|---|
| Sign-in form, wrong password rejected, correct password accepted | pass |
| Overview shows lead, project, asset and event counts | pass |
| CRM & Leads: filters, search, empty state | pass |
| Projects, Quotations, 3D Assets, CMS, Analytics | render, no console errors |
| 3D Assets: upload panel, file picker, upload to storage, row appears | pass (real 27-byte GLB uploaded, key recorded, then removed) |
| Team & Access: add-member form, account list, role select, disable | pass |
| Mobile 390x844: navigation stacks, forms go single column, no horizontal overflow | pass |
| Arabic RTL: whole layout flips, console navigation and consent bar translated | pass |
| Browser console during the sweep | no errors |

## API behaviour verified on production

- Order webhook with a valid HMAC: 202 and a lead created; invalid HMAC: 401.
- Backup with `CRON_SECRET`: snapshot written to the bucket and downloadable; without it: 401.
- Upload presign → PUT → complete → presigned GET returned the exact bytes.

## Not verified

- Keyboard-only navigation and screen-reader pass.
- Real iOS/Android AR handoff (`model-viewer`/Quick Look) on a physical device.
- A live store install for Salla, Shopify or WooCommerce: needs a merchant account.
- Load/soak behaviour: the free tiers cap requests per day and the app has not been profiled under concurrency.
