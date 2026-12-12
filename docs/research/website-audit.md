# StepInside — Website & Channel Accessibility Audit

## Inspection Log
- **Target Domain:** `https://stepinside.me/`
- **Date Accessed:** 2026-12-12
- **Direct HTTP Fetch Status:** **Inaccessible from sandbox egress proxy**
  - Command tested: `curl -v --max-time 8 https://stepinside.me/`
  - Exact error observed: `curl: (35) OpenSSL/3.0.22: error:0A000438:SSL routines::tlsv1 alert internal error` during TLS 1.3 handshake through sandbox proxy (`127.0.0.1:62148`).
  - **Integrity Rule Applied:** Direct HTML/CSS source code of `stepinside.me` could not be downloaded in this environment and is NOT claimed to have been directly parsed.

## Publicly Indexed Page & Feature Evidence (via Search Grounding)
Based on verified search-indexed references (`tiec.gov.eg`, `startuplist.africa`, `salla.sa`, `decypha.com`, `fawaterk.com`, `getstepinside.com`, `youtube.com`):
1. **Homepage & Brand Positioning:** Virtual commerce (v-commerce), 3D technology, AR e-commerce, and interactive virtual tours based in Alexandria, Egypt.
2. **Our Products / Integrations:** Dedicated SaaS/plugin product offering including **Salla e-commerce app integration** (`salla.sa`) providing merchants with 3D model viewers and 2D-to-3D conversion tools.
3. **AR E-Commerce:** Browser-based 360-degree product viewer and true-to-scale AR placement in physical space without native app download.
4. **AR Marketing:** Interactive 3D/AR brand experiences for campaigns and retail engagement.
5. **2D to 3D Converter:** AI-assisted workflow converting standard product photos and 2D assets into interactive 3D models.
6. **Interactive Real Estate & Floor Plan Visualization:** Shareable virtual property tours, 3D floor plans, and AR/virtual staging for residential, vacation homes, and commercial spaces.
7. **Contact Channels:** `info@stepinside.me`, `technicalsupport@stepinside.me`.

## Audit Gaps Requiring Live Client Verification
- Exact live navigation menu labels and footer links on `stepinside.me`
- Exact CSS stylesheet tokens, SVG brand mark file, and font-face declarations from `stepinside.me`
- Client logo usage permissions and published portfolio media rights
