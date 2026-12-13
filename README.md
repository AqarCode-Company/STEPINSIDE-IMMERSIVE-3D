# StepInside — Immersive 3D & WebAR Platform

A bilingual (English / Arabic) web experience for interactive 3D product visualization, WebAR previews, floor-plan conversion demonstrations, and real-estate walkthrough experiences.

> **Production status:** This repository is an application prototype / deployment baseline, not yet safe for a public production launch. The current admin APIs are not protected by server-side authentication, and the active persistence layer is a local JSON file. Review [the production-readiness audit](docs/deployment/production-readiness-audit.md) before exposing it to customers.

## Technology

| Area | Current implementation |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Styling / motion | Tailwind CSS v4, Motion |
| 3D / AR | Three.js, WebGL, browser AR capability detection |
| HTTP server | Express 4; Bun production runtime; tsx for development |
| Request validation | Zod |
| Persistence | PostgreSQL through Prisma (`prisma/schema.prisma` + `prisma/migrations/`) whenever `DATABASE_URL` is set; the JSON store at `data/stepinside-store.json` remains only as a local development fallback |
| Console auth | Server-side sessions, seven roles, twelve permissions, emailed password recovery |
| Package manager | Bun (the repository includes `bun.lock`) |

## Quick start

Install the Bun runtime version used by CI. Vite 8 also requires a supported Node.js version for its build tooling.

```bash
bun install --frozen-lockfile
bun run dev
```

The development command starts the Express server and mounts Vite middleware. The application is served at the local address printed by the server.

## Useful commands

| Command | Purpose |
|---|---|
| `bun run dev` | Start Express + Vite middleware for local development |
| `bun run typecheck` | Run TypeScript validation (`tsc --noEmit`) |
| `bun run build` | Build the frontend into `dist/` |
| `bun run start` | Start the Express server; in production it serves the built `dist/` directory |
| `bun run preview` | Preview the Vite frontend only; it does **not** start the Express API |
| `bun run clean` | Remove local build output |

For a full-stack production smoke test, run the build first and then start the Express application:

```bash
bun run typecheck
bun run build
NODE_ENV=production bun run start
```

The production `start` script runs `bun server.ts` directly, so the deployment image/service must include the Bun runtime. `tsx` remains a development-only tool for the Vite middleware workflow. Do not deploy this service to a Node-only runtime without changing and validating the server start strategy.

## Repository map

```text
.
├── data/                 # Current file-backed application store (runtime data)
├── docs/
│   ├── architecture/     # Current and target architecture notes
│   ├── deployment/       # Production and owner launch guidance
│   └── research/         # Brand, service, and source verification notes
├── prisma/               # Proposed PostgreSQL schema; no migrations yet
├── public/               # Public static files, manifest, SEO files, favicon
├── server/               # Current JSON store implementation
├── src/
│   ├── components/        # Shared UI, layout, forms, overlays, motion
│   ├── contexts/          # App-wide state and API bootstrap
│   ├── i18n/              # EN / AR translations
│   ├── pages/             # Public pages and current in-app admin screen
│   ├── three/             # Three.js, AR capability, and 3D workbench modules
│   └── types/             # Shared frontend / backend TypeScript contracts
├── server.ts              # Current Express API and static-file entry point
├── vite.config.ts
└── package.json
```

This is currently a single full-stack application. The admin screen is a route inside the React app, not a separately deployed admin application. The staged destination architecture is documented in [the architecture plan](docs/architecture/target-structure.md).

## Current application areas

- Public marketing pages, service/solution pages, pricing, catalog, contact, and legal content.
- Interactive 3D product and spatial demos.
- English / Arabic interface with RTL / LTR direction switching.
- A current admin interface for leads, projects, quotations, 3D asset metadata, CMS settings, and analytics.
- An Express JSON API used by the website and current admin interface.

## Environment configuration

Copy `.env.example` to `.env` for local work. Keep real credentials in your deployment provider's secret manager; never commit `.env` or production secrets.

The current sample file contains `GEMINI_API_KEY` and `APP_URL` placeholders. The current runtime source does not contain a Google GenAI client or a production OAuth callback implementation, so do not treat those values as proof that Gemini or OAuth is integrated. The Prisma schema requires `DATABASE_URL`, but the current server does not use Prisma.

## Integration status

The Integrations page currently provides embed examples and setup guidance for Salla, Shopify, WooCommerce, and REST usage. This repository does not currently contain production vendor OAuth, webhook, catalog-sync, or installed-app implementations for those services. See the integration matrix in [the production-readiness audit](docs/deployment/production-readiness-audit.md).

## Before launch

Done: server-side authentication and RBAC on every admin API; PostgreSQL with
Prisma migrations and a public-content-only seed; rate limiting, request IDs,
audit logging and security headers.

Still open: 3D asset uploads to object storage, lead-notification email,
error monitoring and backups, and verification of the vendor connectors on the
Integrations page.

Deployment instructions and the environment variable list are in
[docs/deployment/vercel-postgres.md](docs/deployment/vercel-postgres.md).

See [Production Readiness & Owner Go-Live Checklist](docs/deployment/production-readiness-audit.md).
