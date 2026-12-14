# KIM TATTOO STUDIO

A React and plain CSS site with Vietnamese and English copy, light and dark themes, an appointment request form and a public tattoo gallery. The build includes `/styles/`, individual style pages, `/booking/`, `/admin/`, `/privacy/` and `/terms/`.

## Run locally

From this folder with Node.js 24 and npm installed, run:

```sh
npm ci
npm run dev
```

Run the [backend](../Backend/README.md) in a separate terminal for booking, gallery and admin. Vite proxies `/api/v1` to `http://127.0.0.1:3001` by default.

Build and serve the production files locally:

```sh
npm run build
npm run preview
```

Serve `dist/` from the site root with directory index support. On the same origin, route `/api/v1` to the backend.

## Source structure

- Add a page component in `src/pages/` and select it in `src/App.jsx`. For a new direct URL, add an HTML entry with the matching `data-page` value and register it in `vite.config.js`. The existing entries run `public/preferences.js` before loading `src/main.jsx`.
- Add landing sections in `src/features/landing/sections/` and compose them in `src/pages/HomePage.jsx`. Put a feature with its own state and styles under `src/features/`, as the appointment feature does.
- Put reusable UI in `src/components/`. Keep feature-specific CSS next to its owner and add the stylesheet import in `src/main.jsx`, where shared tokens and base styles load first.

## Assets and copy

- `src/i18n/content.js` contains both languages, organized by section within each locale.
- `src/styles/tokens.css` contains theme and responsive layout variables, and `src/styles/global.css` contains base type and shared styles. `src/App.jsx` owns preference changes after the startup script sets the initial values.
- `public/images/` contains the hero and labeled demo WebP files. The portrait and gallery files load as visitors approach them.
- `public/images/logo.png` is the transparent studio logo used by `src/components/brand/` and as the site favicon.
- The build serves Playfair Display and Plus Jakarta Sans WOFF2 files from its own origin, including Vietnamese subsets. The font licenses are in `public/`.

| Role | Light · Nocturne Editorial | Dark · Soulful Nocturne |
| --- | --- | --- |
| Canvas | `#F9F8F6` | `#121213` |
| Card and raised surface | `#F4F4F6` / `#EAE6DE` | `#1A1A1C` / `#242427` |
| Primary and secondary text | `#131315` / `#605E58` | `#F4F0E8` / `#CFC6B4` |
| Accent and CTA fill | `#C5A880` | `#D8BD71` |
| Small accent text and focus ring | `#725B38` / `#725B38` | `#D8BD71` / `#F2C063` |
| Card border | Charcoal at 12% | Gold at 16% |
| Field border and error text | `#8A8175` / `#BA1A1A` | `#8C8984` / `#FFB4AB` |

The canvas, cards, ink, and accent use the component palette in the supplied theme files. The matching front-matter roles supply secondary and error text and the deeper light-mode accent used for legibility. Fields use a stronger border for visibility. Both themes use ivory captions over dark photo gradients.

## Studio content needed

Supply approved tattoo and studio photography, artist portrait and biography, verified reviews or ratings, contact links and privacy contact, opening hours, and the studio’s appointment confirmation and content-use policies. Both policy drafts need studio approval.

<details>
<summary>Demo photo generation prompts</summary>

The bundled photos were created with the built-in image generator and converted to WebP.

- Hero. Cinematic landscape photograph of a tattoo artist in black nitrile gloves tattooing a fine-line botanical design on an adult forearm. Keep the work on the right and charcoal negative space on the left. Use warm sepia, directional softbox light, velvety shadows, and film grain. Exclude blood, logos, typography, and watermarks.
- Portrait. Photorealistic 3:4 editorial portrait of a fictional Vietnamese tattoo artist in a black T-shirt with tied-back hair and tattooed forearms, seated in her studio. Use warm monochrome chiaroscuro and natural skin texture. Exclude words and logos.
- Gallery. Portrait close-ups of a fine-line botanical sprig, a small cursive “still” tattoo, a tiny crescent moon with one star, and a traditional red rose with bold black lines and muted olive foliage. Center each tattoo, use charcoal backgrounds and warm desaturated studio light, and exclude logos and watermarks.

</details>

## Earlier static preview verification

- Production build passed. The package has no lint or test script.
- Refactor verification passed in Vite dev and production preview. In a 28-case comparison with the pre-refactor production build, 19 screenshots matched byte for byte. The other nine retained identical dimensions and averaged at most 0.08 levels of color difference per pixel on a 255-level scale.
- Chromium checked the landing page and both policy routes at 320, 390, 768, 1024, 1280, and 1440 px in all four language/theme combinations. Checks covered page overflow, clipped text, policy deep links and reloads, and local font and image loading.
- The navbar measured 56 px at the tested widths. Preference pills measured 24 px inside at least 44 × 44 px touch targets. Chromium touch emulation verified all five mobile navbar links, section offsets, preference persistence, and the logo's return link from the privacy page.
- Inspected the header, hero, and footer logo crops in both themes. The supplied responsive mockup guides the centered mobile header logo, left-aligned tablet and desktop header logo, and larger mark over the dark hero.
- Playwright verified both preference change orders, the system theme default, reload persistence, mobile menu keyboard operation, anchor offsets, modal focus and dismissal, localized field errors, invalid email, successful demo validation, and clearing personal data when leaving or reloading.
- Browser request and console checks found no third-party requests or submission payloads. axe reported no WCAG A/AA violations in the scanned desktop pages and mobile form states.
- Compared 1280 px screenshots with the Figma frame section by section. The centered hero, framed portrait, focal gallery, appointment panel, and grouped footer follow the reference. The gallery uses four studio styles, and the review section uses an empty state pending verified content.
- Verification used desktop Chromium with emulated viewport widths. Physical devices, other browsers, and studio approval remain unverified.
