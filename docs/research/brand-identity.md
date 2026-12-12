# StepInside — Brand Identity & Design Token System

## Verification Note on Official Visual Assets
Because direct TLS egress to `https://stepinside.me/` returned `OpenSSL/3.0.22 tlsv1 alert internal error` inside the build sandbox, raw CSS variables and original SVG files from `stepinside.me` could not be extracted automatically. In strict accordance with Phase 2.1 ("Do not invent official HEX values" without attribution), the palette and typographic tokens below are documented as the **Platform Design System Specification** tailored for StepInside's Alexandria-rooted architectural & spatial-commerce positioning, ready to swap to exact brand-supplied HEX values via CSS custom properties.

## Visual Direction: Architectural Spatial Studio
- **Positioning:** Precision Egyptian spatial-commerce & 3D engineering studio (grounded, luminous limestone/slate canvas in Light Mode; obsidian studio bay in Dark Mode; focused Cobalt/Indigo spatial accent).
- **Color Architecture (60-30-10):**
  - Light Canvas (60%): `#F8FAFC` (Alabaster Slate) / Surface `#FFFFFF`
  - Dark Canvas (60%): `#0B0F17` (Obsidian Studio) / Surface `#121826`
  - Structural Borders (30%): `#E2E8F0` (Light) / `#1F2937` (Dark)
  - Spatial Accent (10%): `#2563EB` (Cobalt Spatial Blue) with `#0EA5E9` highlight strictly for active 3D axis/focus states
  - Semantic Data States: Emerald `#16A34A` (Nominal), Amber `#D97706` (Review), Crimson `#DC2626` (Alert)
- **Typography (2+1 Rule):**
  - Display & Brand: `Plus Jakarta Sans` (English) + `Cairo` (Arabic bilingual geometric pairing)
  - Body Prose: `DM Sans` (English) + `Cairo` (Arabic)
  - Tabular Telemetry & 3D Coordinates: `JetBrains Mono` (`font-variant-numeric: tabular-nums`)
- **Brand Mark:** Clean geometric isometric portal mark (`StepInside` wordmark + spatial portal emblem in SVG), designed without generic font-only fabrication and isolated in `public/favicon.svg` and header brand component.
