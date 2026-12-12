# StepInside — Research Gaps & Production Activation Checklist

## Recorded Inaccessible Sources
1. `https://stepinside.me/` — TLS 1.3 proxy handshake error (`curl: (35) OpenSSL/3.0.22: error:0A000438:SSL routines::tlsv1 alert internal error`) from sandbox network.
2. Social account direct crawling (LinkedIn, Facebook, Instagram) — Restricted by authentication walls / robots controls; not bypassed per policy.

## Items Requiring Client Approval / Production Supply
1. **Official Brand Vector Pack:** Supply verified `logo-light.svg`, `logo-dark.svg`, and exact brand HEX palette to replace the platform's provisional architectural studio palette tokens.
2. **Authorized Client Portfolio & Case Studies:** Current platform displays clearly labeled **Interactive Sample Demonstrations** (Furniture E-Commerce, North Coast Villa, 2-Bedroom Floor Plan) and verified public milestones (Shark Tank Egypt S1E1, TIEC StartIT, Cinematech, Salla plugin). Real client names, metrics, and GLB models must be uploaded through the Admin 3D Asset Manager before publishing live case studies.
3. **Production Infrastructure Credentials:**
   - PostgreSQL connection string (`DATABASE_URL`) for Prisma migration (`prisma/schema.prisma`)
   - S3-compatible object storage credentials (`S3_BUCKET`, `S3_ENDPOINT`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`) for binary GLB/glTF & KTX2 asset uploads
   - Redis URL for BullMQ background asset compression & analytics aggregation jobs
   - SMTP / Resend / webhook credentials for CRM lead notifications
