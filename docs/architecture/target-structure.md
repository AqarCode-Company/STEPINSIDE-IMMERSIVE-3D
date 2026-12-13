# Target Application Structure

## Current state

The repository is currently a single full-stack application:

- `src/` contains the React public website, the current Admin Dashboard route, shared UI, and Three.js modules.
- `server.ts` contains Express route definitions and production static serving.
- `server/store.ts` contains the active file-backed data store.
- `prisma/schema.prisma` is a proposed PostgreSQL data model, not an active persistence layer.

Do not describe the repository as a frontend/backend monorepo yet. Moving files before extracting API contracts, resolving asset paths, and adding automated tests would create avoidable deployment risk.

## Recommended destination

Move toward a workspace layout in small, verifiable steps:

```text
.
├── apps/
│   ├── web/                    # React + Vite public website and 3D viewer
│   ├── api/                    # Express API (or NestJS after an explicit migration)
│   └── admin/                  # Separate admin app only when product requirements justify it
├── packages/
│   ├── contracts/              # Shared Zod schemas and API request/response types
│   ├── database/               # Prisma schema, migrations, seed scripts and repositories
│   ├── three-engine/           # Reusable Three.js / AR rendering and model utilities
│   ├── ui/                     # Reusable design-system components
│   └── config/                 # Shared TypeScript, lint and build configuration
├── infra/
│   ├── docker/
│   └── deployment/
├── docs/
│   ├── architecture/
│   ├── deployment/
│   └── research/
├── scripts/
├── package.json
└── bun.lock
```

The `admin/` application is a future separation. Today, `AdminDashboard.tsx` is part of the React SPA; it must not be assumed to be a separate app.

## Backend module boundaries

Keep the API modular rather than growing one route file:

```text
apps/api/src/
├── app.ts
├── server.ts
├── config/
├── middleware/
│   ├── authenticate.ts
│   ├── authorize.ts
│   ├── error-handler.ts
│   └── rate-limit.ts
├── modules/
│   ├── auth/
│   ├── users/
│   ├── leads/
│   ├── projects/
│   ├── quotations/
│   ├── models/
│   ├── cms/
│   ├── analytics/
│   ├── uploads/
│   └── integrations/
└── infrastructure/
    ├── database/
    ├── storage/
    ├── email/
    └── observability/
```

Each business module should own its routes/controllers, validation schemas, service/use-case logic, and repository interface. Keep database and vendor SDK code out of HTTP controllers. Shared request/response contracts should be imported by the frontend rather than duplicated.

## Frontend module boundaries

```text
apps/web/src/
├── app/                        # app bootstrap, routing, providers
├── features/
│   ├── solutions/
│   ├── catalog/
│   ├── studio/
│   ├── pricing/
│   ├── integrations/
│   ├── contact/
│   └── admin/                  # until the admin app is split out
├── components/
│   ├── layout/
│   ├── forms/
│   └── ui/
├── services/                   # typed API clients
├── hooks/
├── i18n/
├── styles/
└── assets/
```

Keep Three.js rendering and heavy workbench modules isolated so they remain lazy-loadable. Preserve accessible fallbacks for devices without WebGL/WebAR support.

## Migration sequence

### Phase 0 — Production safety (before launch)

- Implement authentication and server-side authorization.
- Replace the JSON runtime store with PostgreSQL and real Prisma migrations.
- Separate demo fixtures from production seed data.
- Implement asset uploads/storage, notifications, rate limiting, monitoring and backups.
- Add API, integration and end-to-end tests.

### Phase 1 — Modularize without moving the app

- Split `server.ts` into app setup, middleware, and domain route modules.
- Split `server/store.ts` into repository/service boundaries while the database migration is underway.
- Move duplicated API types and Zod schemas into one contract package.
- Introduce typed frontend API clients and eliminate direct ad-hoc fetches from large components.
- Add TypeScript validation, production-build, and automated-test CI checks; document the release process.

### Phase 2 — Extract workspaces

- Move the current React app to `apps/web` and prove that dev, build, routing, and all public assets still work.
- Move the Express service to `apps/api` and configure one local development proxy.
- Add shared contracts and database packages.
- Keep one deployment service initially if that reduces operational complexity.

### Phase 3 — Separate admin and background workloads

- Build `apps/admin` only after role/permission rules and user workflows are agreed.
- Add Redis/BullMQ workers only when 3D conversion, compression, or import jobs need asynchronous processing.
- Add vendor-specific Salla, Shopify, and WooCommerce modules only after each app/API authorization flow and webhook lifecycle are designed.

## Engineering rules

1. Keep secrets and environment-specific values outside source control.
2. Do not delete a source/data/asset file until references and build output have been checked.
3. Require lint, build, unit/API tests, and critical end-to-end tests in CI.
4. Keep API authorization on the server; frontend visibility is not a permission boundary.
5. Store business data in a database and uploaded files in object storage.
6. Keep public content separate from customer, CRM, and internal business data.
7. Document every external integration's owner, credentials, scopes, webhook URLs, data exchanged, and failure/retry behavior.
