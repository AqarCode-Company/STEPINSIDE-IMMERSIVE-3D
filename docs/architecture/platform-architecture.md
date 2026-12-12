# StepInside Platform Architecture

## Runtime Execution Architecture (AI Studio Live Environment)
- **Frontend SPA:** React 19 + TypeScript + Vite + Tailwind CSS v4 (`src/`)
- **3D & Spatial Engine:** Three.js WebGL2 (`src/three/`) with `RoomEnvironment`, `ACESFilmicToneMapping`, software-WebGL detection (`isSoftwareGl`), procedural composite PBR models (`THREE.Group`), live 2D-to-3D floor plan extrusion engine, and progressive WebAR / Scene Viewer / Quick Look capability detector.
- **Backend Service:** Express.js TypeScript server (`server.ts`) mounting Vite middleware in development and serving `/api/*` REST endpoints:
  - `GET /api/bootstrap` — CMS content, navigation, verified solutions, industries, 3D assets, FAQs
  - `POST /api/leads` / `GET /api/leads` / `PATCH /api/leads/:id` — Zod-validated CRM lead capture & pipeline management
  - `GET /api/projects` / `POST /api/projects` / `PATCH /api/projects/:id` — Project & milestone tracking
  - `GET /api/quotations` / `POST /api/quotations` — Itemized quotation builder
  - `GET /api/models` / `POST /api/models` / `PATCH /api/models/:id` — 3D asset metadata, compression status, and publish visibility
  - `PATCH /api/cms` — Live CMS updates for hero copy, banners, FAQs, and contact settings
  - `POST /api/analytics/events` / `GET /api/analytics/summary` — Consent-compliant first-party telemetry & real aggregations
- **Persistent Store:** Atomic file-backed repository (`data/stepinside-store.json`) for instant zero-configuration persistence in the live runtime, paired with `prisma/schema.prisma` for full PostgreSQL production deployment.

## Enterprise Target Blueprint (Angular / NestJS / PostgreSQL)
For scaling to separate microservices, the domain boundaries in `src/types/platform.ts`, `server.ts`, and `prisma/schema.prisma` map 1:1 to:
- `apps/web` (Public Marketing & 3D Experience Portal)
- `apps/admin` (RBAC Operations, CRM, Projects, 3D Asset & CMS Console)
- `apps/api` (Modular API controllers/services/DTOs + BullMQ asset processing + S3 presigned uploads)
