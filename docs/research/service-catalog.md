# StepInside — Service & Capability Catalog

## A. 3D Product Viewer
- **Verified / Advertised:** Interactive 360-degree browser-based 3D product inspection, rotation, zoom, lighting presentation, embeddable storefront viewer.
- **Demo / Platform Implementation:** WebGL2 Three.js PBR material inspector, camera preset damping, exploded-part slider, variant switcher (walnut, brushed brass, matte slate, travertine).
- **Custom / Enterprise Scope:** Custom SKU configurators, ERP inventory sync, multi-angle CDN texture streaming (Draco/KTX2).

## B. AR E-Commerce
- **Verified / Advertised:** True-to-scale product placement in real physical spaces directly from mobile web browsers without app downloads; MENA e-commerce integration (Salla plugin).
- **Demo / Platform Implementation:** Progressive capability detection (WebXR hit-test, Android Scene Viewer, Apple Quick Look) with transparent device-support messaging and 3D viewer fallback.
- **Custom / Enterprise Scope:** Shopify/WooCommerce/Salla webhooks, automated USDZ + GLB dual-export pipeline.

## C. AR Marketing
- **Verified / Advertised:** Interactive AR brand experiences, virtual showroom activations, campaign engagement tracking (heat maps / interaction analytics).
- **Demo / Platform Implementation:** Shareable campaign landing experiences with first-party interaction event telemetry (`demo_started`, `model_rotated`, `ar_started`).
- **Custom / Enterprise Scope:** Custom WebAR image-tracking packaging, social AR filter bridges, QR campaign analytics.

## D. 2D to 3D Converter
- **Verified / Advertised:** AI-assisted conversion of standard 2D product images/drawings into interactive 3D assets.
- **Demo / Platform Implementation:** Interactive 2D-to-3D & blueprint conversion workbench demonstrating upload, structural parameterization, material assignment, live Three.js preview, and GLB/JSON specification export.
- **Third-Party / Production Activation:** Requires GPU photogrammetry / neural mesh reconstruction microservice worker (documented in API integration boundary).

## E. Interactive Real Estate
- **Verified / Advertised:** Virtual property tours, shareable 3D property links for developments, vacation homes, and retail units.
- **Demo / Platform Implementation:** Interactive 3D architectural diorama & unit explorer with lighting modes (Daylight, Golden Hour, Evening) and room hotspots.

## F. Floor Plan Visualization
- **Verified / Advertised:** Turning 2D architectural floor plans into interactive 3D walkthroughs and staged interiors.
- **Demo / Platform Implementation:** Live interactive 2D-blueprint-to-3D extrusion tool in the browser: switch layouts, adjust wall height/finish, toggle furniture staging, inspect in 3D orbit or top-down architectural plan view.
