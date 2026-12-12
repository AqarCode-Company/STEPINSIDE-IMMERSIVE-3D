# Phase 4 — Repository Inspection & Correction Plan

> **Execution Gate:** Ready to execute immediately upon project owner approval of the target company identity.

## 1. Audited Files Containing Company-Specific References (29 Files)
- **SEO & App Manifests:**
  - `/index.html` (`<title>`, meta description, Open Graph, JSON-LD `Organization` schema)
  - `/metadata.json` (`name`, `description`)
  - `/public/favicon.svg`, `/public/manifest.webmanifest`, `/public/robots.txt`, `/public/sitemap.xml`
- **Database Seed, API & Store:**
  - `/server/store.ts` (CMS settings, solutions, industries, sample case studies, sample CRM leads/projects/quotations, FAQs)
  - `/data/stepinside-store.json` (runtime store file — to be migrated to neutral/target-company store key)
  - `/prisma/schema.prisma` (schema header comments; normalized entity structure remains reusable)
- **Frontend Copy, Context & Pages:**
  - `/src/i18n/translations.ts` (EN & AR brand copy, hero, story, media/broadcast copy, forms)
  - `/src/contexts/AppContext.tsx` (`localStorage` keys & bootstrap typing)
  - `/src/components/layout/SiteHeader.tsx`, `/src/components/layout/SiteFooter.tsx`
  - `/src/pages/HomePage.tsx`, `/src/pages/SolutionsPage.tsx`, `/src/pages/StudioPage.tsx`, `/src/pages/PublicSubpages.tsx`, `/src/pages/AdminDashboard.tsx`
  - `/src/three/FloorPlanWorkbench.tsx` (exported glTF spec metadata string)
- **Research & Architecture Documentation:**
  - `/docs/research/*.md`, `/docs/research/asset-inventory.csv`, `/docs/architecture/platform-architecture.md`, `/docs/qa-checklist.md`

## 2. Planned Correction Steps (Post-Confirmation)
1. Create a single source-of-truth config (`src/config/company-source-of-truth.ts`) storing verified fields with source URLs, verification status, and `"Not verified"` defaults for unavailable fields.
2. Purge all unconfirmed/previous company names, emails, locations, services, and sample records across `server/store.ts`, `data/*`, `index.html`, `metadata.json`, `public/*`, `src/i18n/translations.ts`, and `src/pages/*`.
3. Replace or remove any non-applicable generated imagery in `src/assets/images/` if the confirmed company operates in construction/contracting rather than retail/virtual commerce.
4. Preserve the existing reusable UI system, Three.js 3D/AR calibration engine, theme/RTL shell, and Admin CRM/Projects/CMS/Analytics architecture.
5. Run Phase 5 QA grep sweep across the entire repository, execute `npm run lint` (`tsc --noEmit`), `npm run build`, and verify all updated pages.
