# Nordisk Flow

A static bilingual (Danish & English) marketing and technical showcase site for households in North Zealand and Greater Copenhagen — framed around **local-only privacy — zero vendor cloud, everything runs strictly inside the home on the customer's own Homey Pro** — and **effortless everyday simplicity for the whole family, with complex multi-system engineering hidden quietly underneath**. GitHub Pages serves the repository root directly with zero build step and zero external runtime dependencies. Run `python3 -m http.server` for a local preview.

## Architecture & Pages

- **Danish pages (root):** `index.html`, `showroom.html`, `teknik.html`, plus bilingual `404.html`
- **English pages (`en/`):** `en/index.html`, `en/showroom.html`, `en/technology.html`
- **Consolidated styles & vanilla JS (`assets/`):** Single `bundle.css` stylesheet paired with modular ES2020 scripts (`site.js`, `routine.js`, `lorraine.js`, `demo.js`, `technology.js`). Fonts (`Cormorant Garamond` and `DM Sans` WOFF2) and WebP imagery are served locally.
- **SEO & GEO files:** `llms.txt` (concise executive directory), `llms-full.txt` (full structured RAG reference), `robots.txt` (explicit AI crawler allowances), and `sitemap.xml` (reciprocal `hreflang` for all 6 canonical pages).

## Local-Only Privacy Architecture (central positioning)

- **100% local, zero vendor cloud:** Nordisk Flow runs no servers, no central user accounts, no telemetry and no tracking. Dashboard, backend, lights, heating, locks, sensors, household history and Lorraine's built-in brain run on the customer's own Homey Pro and keep working offline.
- **Direct, opt-in only:** electricity prices, weather, school, calendars, groceries and optional cloud AI connect directly from the customer's Homey Pro to the service — never through Nordisk Flow. Turn them off and 100% stays inside the house.
- **Where it lives on the site:** flagship `#privatliv` band on both homepages (`index.html`, `en/index.html` — keep the same hash for DA↔EN continuity), the `.privacy-matrix` truth table in `teknik.html#privatliv` / `en/technology.html#security`, workflow #8 in both showrooms, plus matching FAQ, JSON-LD, `llms.txt` and `llms-full.txt` entries. Keep all of them in sync.

## Verified Product Facts Reflected on Site

All copy and structured data match the verified `homeypro` reference system:

- **Privacy principle (`#privatliv`):** 100% local operation by default — Lorraine's memory, house status and built-in brain run locally with no cloud AI; local Ollama supported; Gemini, OpenAI and Claude are strictly optional.
- **Core UX principle (`#enkelthed`):** Cleanly separates **29 everyday household controls** (4 mobile favourites, 4 scroll-free wall-tablet screens, kids/guest views, plain-language Lorraine AI + 1-tap Undo) from **17 hidden admin tools** and dual simple/technical heat-pump views (`dashboard-heat-simple-*.webp` default family view vs. `dashboard-heat-*.webp` engine room).
- **69 Lorraine AI tools** across **9 progressive-loading skills** (plus custom learned skills)
- **5 AI modes:** `local`, `gemini` (with Gemini Live voice & 8 TTS voices), `openai`, `anthropic`, `ollama`
- **6 UI surfaces:** Desktop panoramic overview, 4-screen zero-scroll wall tablet kiosk + 90s-idle live screensaver, mobile phone view, strict-ES5 smart TV `/tv` app, Homey Pro SDK v3 dashboard app (113 REST `/api/` routes + SSE), and standalone heat-pump app (`v1.1.0`, 3 drivers, 23 capabilities, 7/3/10 Flow cards, pinned-TLS local heat-pump LAN)
- **10 "2+2=5" compound workflows** showcased on `showroom.html` / `en/showroom.html`
- **18 anonymised dashboard screen pairs (36 DA/EN WebP files)** — 2× Retina captures (`2560×1600` landscape, `2560×2240` technical heat pump, `1920×1800` Lorraine cards, `780×1688` mobile) incl. panoramic Around the House live diagram, 4-screen kiosk & live screensaver, Smart Price 30d controller, simplified bloom heat pump, weekly meal plan and Lorraine Øresund Answer Cards — with a grouped gallery and native `<dialog>` lightbox (keyboard `Escape` and arrow-key navigation)
- **14 Danish supermarket chains** compared via eTilbudsavis, **15 mapped robot-vacuum rooms** across 2 floors, **5 RBAC roles**, **8-second single-use conditional Undo (HTTP 409)**, and **46-entry Household vs. Admin separation**

## Interactive Features

- **Flagship `#privatliv` Liquid Glass band** with a 3-zone privacy flow (`.privacy-zone`: 100% local · zero vendor cloud · opt-in direct), 4 privacy pillars and a deep link to the local security architecture
- **Stacked keynote hero (`.hero-showcase`)** with unobstructed 2× Retina panoramic house overview framed inside Midnight/Limestone/Amber Liquid Glass, inline simplicity pill, and click-to-zoom `<dialog>` lightbox
- **Simple-outside / advanced-inside `#enkelthed` showcase** comparing the everyday family heat-pump view side-by-side with the hidden engine-room schematic (both click-to-zoom)
- **Full-width Liquid Glass Surface Switcher** (`role="tablist"` with keyboard navigation) featuring 5 distinct 2× Retina surfaces (wall tablet, overview, screensaver, mobile, Lorraine) with click-to-zoom lightbox
- **Shared departure routine** (`sessionStorage` synced across pages and DA/EN switch) with Liquid Glass status card and dynamic SVG DK2 chart
- **DK2 30-day Smart Price interactive SVG simulator** (`#price-sim`) with cold-weather COP guard (`guard_cold`) and living-room comfort floor guard (`guard_room`)
- **Inline & showroom price estimator** (exact published DKK/EUR pricing incl. 25% Danish VAT, seamless handoff to `#enquiry`)
- **Low-friction contact flow** with one-click copy email, quick-pick compatibility pills, optional `data-booking-url` hook and webmail draft fallback

Keep public prices (`DKK 18,000 / €2,400`, `from DKK 54,000 / €7,200`, `DKK 9,000/year / €1,200/year`, all incl. 25% Danish VAT), JSON-LD `@graph`, `llms.txt`, `llms-full.txt`, `robots.txt` and `sitemap.xml` in sync. All interactive demos and screenshots use fictional, anonymised Hellebæk showcase data.

## Photography

The home and food photographs illustrate household situations. The following source collections document the photographs and their CC0 provenance:

- Breakfast — Foodiesfeed, [Croissants and coffee at home](https://www.foodiesfeed.com/free-food-photo/relaxing-with-croissants-and-coffee-espresso-at-home/), via [Cortado](https://github.com/Automattic/themes/blob/trunk/cortado/readme.txt).
- Supper — [PxHere photograph 1280952](https://pxhere.com/en/photo/1280952), via [Al Dente](https://github.com/Automattic/themes/blob/trunk/aldente/readme.txt).
- Living room and pendant lamp — [Ron photograph collection](https://github.com/Automattic/themes/blob/trunk/ron/readme.txt).
- House and garden gate — [Rawpixel photograph 430392](https://www.rawpixel.com/image/430392/free-photo-image-canada-window-house-exterior), via [Cottage](https://github.com/Automattic/themes/blob/trunk/cottage/readme.txt).
