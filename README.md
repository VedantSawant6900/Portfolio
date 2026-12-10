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

- `index.html` — home: intro, current work, current role, education, personal projects, contact
- `projects/` (Case studies), `personal-projects/` (Projects), `experience/`, `education/` (degrees and certifications), `contact/` — section pages
- `terminal/` — hidden terminal easter egg (linked from the footer, not indexed); behavior in `site-assets/contact.js`
- `404.html` — not-found page (Netlify serves it for unknown paths)
- `_redirects` — Netlify redirect for the retired `/certifications/` page (now a section of `/education/`)
- `site-assets/site.css` — all site styles ("Lineage" design: purple palette with a hand-drawn doodle layer); follows the system light/dark setting, with a header toggle
- `site-assets/site.js` — theme toggle, mobile menu, the animated career graph on the home page, San Francisco clock, copy-email button
- Fonts (Space Grotesk, IBM Plex Sans, IBM Plex Mono, Caveat for handwritten notes) load from Google Fonts
- `site-assets/favicon.svg`, `site-assets/icons/`, `site-assets/og-image.png` — icons and the link-preview card (`og-image.svg` is its source)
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
