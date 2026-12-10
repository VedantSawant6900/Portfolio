# Vedant Sawant Portfolio

Static portfolio site for Vedant Sawant.

## Overview

This repository contains the public portfolio for Vedant Sawant, focused on backend engineering, data systems, MLOps, and applied AI work. The site is implemented as a static multi-page HTML/CSS/JavaScript project and can be deployed directly to any static host.

## Pages

- Home
- Experience
- Projects
- Certifications
- Education
- Contact

## Local Development

Run a local static server from the repository root:

```bash
python3 -m http.server 3000
```

Then open:

```text
http://localhost:3000
```

## Project Structure

- `index.html` — homepage
- `experience/`, `projects/`, `certifications/`, `education/`, `contact/` — section pages
- `404.html` — not-found page (Netlify serves it for unknown paths)
- `site-assets/base.css` — prebuilt Tailwind utility styles
- `site-assets/vedant-home-overrides.css` — site theme and custom components
- `site-assets/fonts/` — self-hosted Inter (latin, variable weight)
- `site-assets/icons/`, `site-assets/og-image.png` — app icons and the link-preview card (`og-image.svg` is its source)
- `images/` — project artwork (WebP)
- `robot-hero.js` — animated 3D hero model (Three.js)
- `portfolio.js` — shared page behavior: page transition, mobile menu, skill tabs, robot loader
- `scripts/build-layout.mjs` — keeps shared page regions, `sitemap.xml` and `robots.txt` in sync

## Shared layout

The `<head>` assets and meta tags, header (desktop and mobile nav), footer and script tag are
generated into every page between `<!-- @layout:NAME -->` markers. Edit them in
`scripts/build-layout.mjs`, then run:

```bash
npm run layout
```

Bump `ASSET_VERSION` in that script whenever CSS or JS changes so browsers fetch fresh copies.
`SITE_URL` sets the canonical, Open Graph and sitemap addresses (currently
https://vedants6900.netlify.app/): update it if the site moves. `npm run layout:check` fails if any page is out of date.

## Deployment

The site is hosted on Netlify at https://vedants6900.netlify.app/. No build step is needed at
deploy time: commit the output of `npm run layout` and push to `main`; the repository contents
are served as static files.
