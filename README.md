# Nordisk Flow

A static bilingual (Danish & English) marketing and technical showcase site for households in North Zealand and Greater Copenhagen. GitHub Pages serves the repository root directly with zero build step and zero external runtime dependencies. Run `python3 -m http.server` for a local preview.

## Architecture & Pages

- **Danish pages (root):** `index.html`, `showroom.html`, `teknik.html`, plus bilingual `404.html`
- **English pages (`en/`):** `en/index.html`, `en/showroom.html`, `en/technology.html`
- **Consolidated styles & vanilla JS (`assets/`):** Single `bundle.css` stylesheet paired with modular ES2020 scripts (`site.js`, `routine.js`, `lorraine.js`, `demo.js`, `technology.js`). Fonts (`Cormorant Garamond` and `DM Sans` WOFF2) and WebP imagery are served locally.
- **SEO & GEO files:** `llms.txt` (concise executive directory), `llms-full.txt` (full structured RAG reference), `robots.txt` (explicit AI crawler allowances), and `sitemap.xml` (reciprocal `hreflang` for all 6 canonical pages).

## Verified Product Facts Reflected on Site

All copy and structured data match the verified `homeypro` reference system:

- **69 Lorraine AI tools** across **9 progressive-loading skills** (plus custom learned skills)
- **5 AI modes:** `local`, `gemini` (with Gemini Live voice & 8 TTS voices), `openai`, `anthropic`, `ollama`
- **6 UI surfaces:** Desktop panoramic overview, 4-screen zero-scroll wall tablet kiosk + 90s-idle live screensaver, mobile phone view, strict-ES5 smart TV `/tv` app, Homey Pro SDK v3 dashboard app (113 REST `/api/` routes + SSE), and standalone heat-pump app (`v1.1.0`, 3 drivers, 23 capabilities, 7/3/10 Flow cards, pinned-TLS local heat-pump LAN)
- **10 "2+2=5" compound workflows** showcased on `showroom.html` / `en/showroom.html`
- **18 anonymised dashboard screen pairs (36 DA/EN WebP files)** — incl. panoramic Around the House live diagram, 4-screen kiosk & live screensaver, Smart Price 30d controller, simplified bloom heat pump, weekly meal plan and Lorraine Øresund Answer Cards — with a grouped gallery and native `<dialog>` lightbox (keyboard `Escape` and arrow-key navigation)
- **14 Danish supermarket chains** compared via eTilbudsavis, **15 mapped robot-vacuum rooms** across 2 floors, **5 RBAC roles**, **8-second single-use conditional Undo (HTTP 409)**, and **46-entry Household vs. Admin separation**

## Interactive Features

- **Split coastal hero** with floating Liquid Glass tablet and phone previews
- **Dark-glass Surface Switcher** (`role="tablist"` with keyboard navigation)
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
