# shrihealth

Clickable demo of the Shri Healthcare platform with sample data. No build step and no dependencies.

**Live demo:** https://jaishree29.github.io/shrihealth/

| Page | What it shows |
|---|---|
| `index.html` | Patient app (iPhone frame on desktop, full screen on phones) |
| `website.html` | Marketing website |
| `admin.html` | Admin panel for Health Managers |
| `nurse.html` | Nurse portal for home visits |
| `brand.html` | Brand brief, palette and typography |

Use the bar at the top of any page to switch between them. **Customize** changes the font, brand colour and the member's hospital across all pages (saved in your browser).

Deep links into the app skip sign-up: `#today`, `#health`, `#reports`, `#visits`, `#profile`, `#report-lipid`, `#metric-heart`, `#book`, `#plans`, `#history`, `#privacy`.

## Run locally

```
npm start        # or: node server.js
```

Then open http://localhost:5173.

## Structure
- `css/tokens.css` design tokens (colour, type, motion, font and colour variants)
- `css/base.css`, `components.css`, `screens.css` patient app · `site.css` website · `admin.css` admin panel · `nurse.css` nurse portal · `demobar.css` shared demo bar
- `js/nav.js` navigation stack, swipe-back, sheets, tabs · `js/motion.js` momentum scrolling · `js/charts.js` SVG charts · `js/ui.js` markup helpers
- `js/data.js` sample data shared by every page · `js/demobar.js` switcher and Customize drawer
- `js/screens/*` patient app screens · `js/site.js` website · `js/admin.js` admin panel · `js/nurse.js` nurse portal

All people, hospitals, readings and reports are sample data.
