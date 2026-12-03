# Tarmac Motors: front-end handoff

Approved design, 3 December 2026. Dark theme only (the client asked for dark), desktop and phone.

- **Home**, **Inventory** (SRP) and **Vehicle** (VDP) are the approved design. The client's one change on approval, the "Contact us for CARFAX" button on the VDP, is in.
- **About Us, Sell Your Car, Services, Car Storage, Contact** were built after approval on the same design system, with the client's own photos.
- **Privacy Policy, Terms and Conditions, Sitemap** are linked from the footer's bottom row.
- The full list, with sources and what is simulated, is in **PAGES.md**.

Live preview: https://sigovs.github.io/TARMAC/v3/

## Contents

| Folder | What it is |
|---|---|
| `site/` | The front end: plain HTML, CSS and JavaScript. No framework, no build step |
| `reference/` | Full-page screenshots of every page (1440 and 390) and key states (drawers, menu, photo viewer, dropdown, no results, sold car, unknown car, form sent) |
| `PAGES.md` | Every page, its file and its source |

Run it from any static server, for example `cd site && python3 -m http.server 8000`. Opening the files straight from disk is not supported (the home motion module and the map need http).

## Not part of this handoff

The design is final, the wiring is not.

- **Forms send nothing.** Every form carries `data-preview-form`. One listener in `home.js` ("forms: preview only") stops the submit, shows the form's thank-you line (`data-success`, or the default) and resets the form. Connect it there to the dealer's lead inbox. Add sending and error states: the page shows "thank you" straight away. This covers the Sell offer form, the Services and Storage requests, Contact, the home page forms, and the drawer forms (Ask About This Car, Contact Us for CARFAX, Ask About Services, Ask About Storage, Share by email).
- **Text to Phone** shows the dealer's number and a message preview, or opens Messages (`sms:`). **Share** offers Copy link, Text to phone, Email app and the native share sheet.
- **Saved cars** (the heart) are kept in `localStorage` under `tarmac-saved`, per visitor. There is no Saved page yet.
- **Inventory** is `window.TARMAC_INVENTORY` in `assets/js/data.js`: 10 sample cars. Replace it with the live feed (fields below).
- **VIN Decoded** shows model-level sample values from `data.js`. On the platform the VIN decoder fills it per car.
- **CARFAX:** the logo is a recoloured white-on-dark version of the public CARFAX logo. Use the dealer's official CARFAX partner badge on the platform. The button asks for the report through the drawer; there is no public report link (the client's choice).
- **Video** on the VDP is a poster that loads the YouTube player (youtube-nocookie) only on click. The sample cars use other dealers' walkaround videos.
- **Instagram feed** on the home page is simulated with our placeholder photos. On the platform it pulls the account's latest posts.
- **Map:** a Google Maps embed without a key, grey via a CSS filter. Swap it for the platform's map if it has one.
- Analytics, cookie consent and search engine settings are not set up. Only `design-system.html` is `noindex`.

## Files

```
site/
  index.html  inventory.html  vehicle.html?car=<id>
  about.html  sell-your-car.html  services.html  car-storage.html  contact.html
  privacy-policy.html  terms-and-conditions.html  sitemap.html
  design-system.html             reference page, not linked from the site (noindex)
  assets/css/site.css            the whole site, one file, tokens at the top
  assets/css/ds.css              layout of design-system.html only
  assets/js/data.js              sample inventory (window.TARMAC_INVENTORY)
  assets/js/home.js              shared by every page: header, menu, drawer, cards, rail, SRP filters, dropdowns, forms
  assets/js/vdp.js               vehicle page
  assets/js/smooth-scroll.js     Lenis setup
  assets/js/overlays.js          home only: pinned sections
  assets/js/motion.js            home only: hero entrance (Anime.js)
  assets/js/ds.js                design system page only
  assets/img/brand/              Tarmac logo (SVG), favicons, CARFAX logos
  assets/img/client/             the client's photos, web copies
  assets/img/site/               generated images (gen-*.jpg, prompt and model in the .json beside each)
  assets/img/inv/<car-id>/       sample inventory photos, 01.jpg …
  assets/img/PROVENANCE.md       where every image comes from
```

Script order on every page: `data.js → home.js → Lenis → smooth-scroll.js`, then `vdp.js` on the VDP, or `overlays.js` and `motion.js` on the home page.

**The header, phone menu, side drawer (with its `tpl-*` templates) and footer are the same markup on every page: make them shared partials.** The only differences: the current page's nav link carries `aria-current`, and the home page links carry `data-section`.

External dependencies, all pinned: Archivo (Google Fonts), Lenis 1.3.27 (unpkg), Anime.js 4.5.0 (jsDelivr, home only).

`PROVENANCE.md` also lists images from earlier rounds that are no longer used; those files are not in this package.

## Tokens (top of `site.css`)

| Token | Value | Use |
|---|---|---|
| `--bg` | `#101113` | Page ground |
| `--bg-raised` / `--bg-sunk` | `#17181b` / `#0a0b0d` | Raised sections / sunk fields |
| `--line` / `--line-strong` | `#292b2f` / `#3a3d42` | Dividers / control borders |
| `--text` | `#eef0f2` | Text, primary buttons, the light offer card |
| `--text-muted` / `--text-faint` | `#a4a8ae` / `#878b92` | Secondary text (7.9:1 / 5.4:1 on `--bg`) |
| `--accent` | `#b98b5e` | Bronze, the client's choice. Small marks only: focus rings, link hover, the saved heart, the hero slide number, selection. Never a fill or a large area |
| `--on-light`, `--paper-field`, `--paper-line`, `--paper-muted` | `#121316`, `#f8f9fa`, `#cfd3d8`, `#4f535a` | The light offer card (`.panel--light`), the one light surface |
| `--glass` / `--glass-line` | `rgb(16 17 19 / .42)` / `rgb(238 240 242 / .12)` | Glass cards and forms over photos (with a backdrop blur) |

**Layout:** content up to 1440px (`--max`). Gutter `clamp(20px … 80px)`. Section spacing `--section`: `clamp(72px … 144px)`. Spacing steps `--s-1` … `--s-8` = 8, 16, 24, 32, 48, 64, 96, 128px. Corners 4px (6px for large cards). Header 64px; transparent over a photo head, solid after 8px of scroll.

### Type

One typeface: **Archivo** (variable width and weight). Headings use width 106–112.

| Role | Size |
|---|---|
| Hero title (`--fs-hero`) | 34 → 96px |
| Page head title (`.page-hero__title`) | 40 → 80px |
| Section title (`--fs-h2`) | 32 → 52px |
| Card title (`--fs-h3`) | 21px |
| Lead (`--fs-lead`) | 17 → 20px |
| Body (`--fs-body`) | 17px |
| Small / labels (minimum) | 15px / 14px |

### Breakpoints

`480`, `560` small fixes · `768` tablet: two-column grids, page head photo 3:2 · `1024` desktop: header nav instead of the menu button, half-bleed photos, three cars across, sticky side column on the VDP · `1200` wide fixes. Checked at 1920, 1440, 1024, 768 and 390.

## Components

| Block | Class | Notes |
|---|---|---|
| Header | `.site-header` | Logo, nav, phone. Transparent over `.hero` / `.page-hero`, a solid bar after scroll (`.is-scrolled`) |
| Phone menu | `.menu` | Native `<dialog>`: focus trap and Esc |
| Side drawer | `.drawer` | Native `<dialog>`, slides in from the right (560 ms in, 380 ms out, no overshoot). Content is cloned from `<template id="tpl-…">`. Opened by `data-drawer="car|services|storage|text|share"`; `data-ask="carfax"` sets the CARFAX title and message; `data-service="…"` ticks a service |
| Button | `.button`, `--primary`, `--secondary`, `--dark`, `--block` | One height everywhere |
| Field, dropdown | `.field`, `.dd` | `.dd` is a custom listbox that replaces the browser's own dropdown on mouse devices (the client rejected the native one). Touch devices keep the OS picker. The native `<select>` stays in the form and holds the value |
| Car card | `.car` | Photo arrows and counter on every card, wrapping round. Save, Text to Phone, Share, Details. `.car--sold` |
| Home rail | `.rail`, `.car-grid--rail` | All cars in one row, three in view on desktop, side arrows |
| Hero | `.hero` | Two slides, **changed by hand only, never autoplay** (the client disliked autoplay). Prev / next and a "01 / 02" counter |
| Pinned sections | `.overlay`, `.overlay__pin`, `.overlay__sheet` | Home only. A section pins and the next slides over it as a rounded sheet (CSS sticky; `overlays.js` sets `--pin-top`) |
| Photo band | `.band` | Heading at the top and glass cards at the bottom over a photo, full screen |
| Steps | `.steps` | "01 / 02 / 03", large faint numerals |
| Offer card / glass form | `.panel--light`, `.panel--glass` | |
| SRP | `.srp`, `.finder` | Search, Year, Make (Model follows Make), Sort. `?q=` comes from the home search bar. Empty state with Clear all |
| VDP | `.vdp`, `.vdp__*` | Edge-to-edge gallery, sticky side column on desktop when the screen is at least 840px tall, Sell Your Car instead of finance (the dealer does no financing), CARFAX button, Description (always open), VIN Decoded, Video, Photos grid. On phones Description comes before Sell Your Car. Unknown id: "This car isn't on the lot" |
| Photo viewer | `.lightbox` | Native `<dialog>`, arrows, keys, swipe, never autoplays |
| Page head | `.page-hero`, `.page-hero--full` | Inner pages. `--full` (About, Sell, Services, Storage): the photo runs edge to edge and fills the first screen, fading into the ground at the bottom; the title sits below the car, never over it. Plain `.page-hero` (not used at the moment): half-bleed photo on the right on desktop. Focal point per photo: `--pos` (phones) / `--pos-lg` (desktop) |
| Page band | `.page-band` | The Storage request form over a full-bleed photo. Services and Contact put the same glass form on the raised ground. The glass request forms are a little denser than other forms (46px fields) |
| Footer | `.site-footer`, `.footer-map` | Map with an address card, columns, bottom row with the legal links |

JavaScript hooks are `data-*` attributes; classes are for styling and states (`is-open`, `is-scrolled`, `is-done`).

## Motion

The client asked for little motion ("less animations on the site the better"; no bouncing, no floating, no autoplay).

- **Smooth scroll:** Lenis, off under reduced motion; touch scrolling stays native. Scrollable panels carry `data-lenis-prevent`.
- **Home hero, on load, once:** the headline rises line by line, the two buttons pull in from the right. On a slide change the old lines leave and the new ones rise; the photo crossfades. All on one ease with no overshoot. `motion.js` can be dropped and the page is complete without it.
- **Pinned sections** on the home page (above).
- **Hovers:** glass cards and car cards get a lighter surface and a thin blue line. Nothing lifts or moves.
- **Ambient grounds** (`.fx-ambient`: Inventory, social, footer): a slow blue glow and film grain. Stopped under reduced motion.
- **Reduced motion:** no Lenis, no entrances, no drifting. Drawers and menus simply appear. Everything is visible and usable.

## Data (`assets/js/data.js`)

`window.TARMAC_INVENTORY` is an array of cars.

| Field | Notes |
|---|---|
| `id` | URL id: `vehicle.html?car=<id>` |
| `year`, `make`, `model`, `trim` | |
| `price` | number, or `null` for "Call for price" |
| `miles` | number, or `null` (not shown) |
| `transmission`, `transmissionLabel` | `'manual'` / `'automatic'` / `null`; the label is shown |
| `note` | one line on the card |
| `photos` | paths; the card and the VDP use all of them |
| `status` | `null`, `'coming-soon'` or `'sold'` |
| `vin` | `{ body, engine, drivetrain }` for VIN Decoded; missing fields are left out |
| `vinNumber`, `stock`, `exterior`, `interior`, `description`, `highlights`, `video`, `carfaxNote` | VDP only, optional. Empty fields don't show |

The cars are **samples**: photos and listing text come from other dealers' listings in our past projects. Three cars have one photo, repeated so the arrows behave like a real listing.

## To confirm with the client before launch

1. **Photos:** photographer, usage rights and credit for the client's photos (supplied without names or terms), and whether any of them shows their building. One of them (the Car Storage head) had its licence plate removed by a small AI edit: say so to the client.
2. **Generated images:** the Services head and the Storage backgrounds (`gen-services-studio.jpg`, `gen-storage-warehouse.jpg`) are AI-generated placeholders. The client said "no AI images", and the warehouse can read as their premises. Replace them with real photos.
3. **Simulated copy:** the About paragraph, the service one-liners, the Sell step lines, the four About cards.
4. **Hours** (shown on Contact, About and home), **storage durations and terms**, **which partner shop** does the services.
5. **Instagram handle:** assumed to be @tarmacmotors like TikTok.
6. **Privacy Policy and Terms and Conditions are samples only: the client fills in their own text.** (Privacy is the AAN master template; Terms is Superior Motors' text adapted, the AAN demo has none.)
7. **Logo:** the client's SVG is used as supplied.
