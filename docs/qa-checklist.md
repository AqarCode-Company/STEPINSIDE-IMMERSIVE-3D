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

## Accessibility and performance pass (2026-12-13)

Verified in a real browser against the production deployment, not by code reading alone.

**Accessibility (public pages + console).** Keyboard order walked with real Tab presses,
computed focus styles read from the live DOM, colour contrast measured on rendered text
with gradient and layered backgrounds excluded.

Fixed in this pass:

- Skip link to `#main-content` plus a focusable `<main>`, and focus moved to the main
  landmark on every route change so keyboard and screen-reader users are not left on the
  previous page's focus position.
- `FormField` now generates an id and wires `label[for]`, `aria-required`, `aria-invalid`
  and `aria-describedby` to the control it wraps. Before this the visible labels were not
  programmatically associated, so screen readers announced unnamed fields on the inquiry form.
- Range sliders fall back to a generated id, so their labels always resolve.
- Footer newsletter field labelled; one `h1` on every page (`SectionHeading` gained a
  `level` prop, page titles pass `level={1}`).
- Global `:focus-visible` ring (2px, blue in light mode, lighter blue in dark mode) instead
  of the UA default that disappears on dark surfaces.
- Light-mode small text raised from `slate-400` to `slate-500`, dark-mode muted text raised
  from `slate-500` to `slate-400`, amber meter label to `amber-700`. Measured result: zero
  text below WCAG AA on the home, solutions, studio, catalog, pricing and admin pages in
  either theme.

**Performance.**

- The four photographic assets were unoptimised JPEGs (737-943 kB each, 3.2 MB total) and
  are now WebP at the same dimensions (81-169 kB, 0.47 MB total). The home page's hero image
  went from 738 kB to 81 kB.
- Vendor chunks are split (react, motion, icons, three) so a deploy only invalidates the app
  chunk, and `three` never rides in the entry bundle.
- `process.env.NODE_ENV` is pinned in the Vite config. Without it, a build whose shell has no
  `NODE_ENV` emits the development React bundle (404 kB vs 210 kB, plus dev warnings); the
  Vercel build happened to set it, a local or CI build would not have.
- Removed the `PCFSoftShadowMap` shadow type dropped in three 0.187 (console warning on every
  3D surface).

Measured first load on the home page, Brotli: HTML 1.5 kB, CSS 12 kB, JS 155 kB
(app 34 kB + react 67 kB + motion 49 kB + icons 9 kB), hero image 81 kB. The 3D viewer's
`three` chunk (287 kB gzip) is a separate lazy chunk loaded after the entry.
