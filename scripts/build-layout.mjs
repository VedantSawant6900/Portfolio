#!/usr/bin/env node
// Keeps the shared parts of every page in sync: <head> assets and meta tags,
// the site header (desktop + mobile nav), the footer, and the script tag.
//
// Each page marks the shared regions with comments, e.g.
//   <!-- @layout:header -->   ...generated...   <!-- /@layout:header -->
// Everything between the markers is overwritten; everything else is page content.
//
//   npm run layout          rewrite the regions in every page, plus sitemap.xml and robots.txt
//   npm run layout:check    fail if any page is out of date (useful in CI)
//
// Bump ASSET_VERSION whenever CSS or JS changes so browsers fetch fresh copies.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

// Public address of the deployed site; used for canonical, Open Graph and sitemap URLs.
const SITE_URL = "https://vedants6900.netlify.app/";
const ASSET_VERSION = "63";
const THEME_LIGHT = "#f6f3ec";
const THEME_DARK = "#13101c";
const YEAR = 2026;

const LINKEDIN = "https://www.linkedin.com/in/vedantsawant6900/";
const GITHUB = "https://github.com/VedantSawant6900";
const RESUME = "site-assets/Vedant_Sawant_Resume.pdf";
const FONTS =
  "https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:ital,wght@0,400;0,500;0,600;1,400&family=Space+Grotesk:wght@500;600;700&display=swap";

const svg = (cls, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="${cls}">${body}</svg>`;

const ICONS = {
  menu: svg("icon-menu", '<line x1="4" x2="20" y1="7" y2="7"></line><line x1="4" x2="20" y1="12" y2="12"></line><line x1="4" x2="20" y1="17" y2="17"></line>'),
  close: svg("icon-close", '<path d="M18 6 6 18"></path><path d="m6 6 12 12"></path>'),
  sun: svg("icon-sun", '<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="m17.66 17.66 1.41 1.41"></path><path d="M2 12h2"></path><path d="M20 12h2"></path><path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path>'),
  moon: svg("icon-moon", '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path>'),
};

// Primary navigation (desktop and mobile).
const NAV = [
  { slug: "", label: "Home" },
  { slug: "projects", label: "Case studies" },
  { slug: "personal-projects", label: "Projects" },
  { slug: "experience", label: "Experience" },
  { slug: "education", label: "Education" },
  { slug: "contact", label: "Contact" },
];

// root: how the page reaches the site root. The 404 page can be served at any
// depth, so it links from the deployed site's absolute path instead.
const PAGES = [
  { file: "index.html", slug: "", root: "./" },
  { file: "projects/index.html", slug: "projects", root: "../" },
  { file: "personal-projects/index.html", slug: "personal-projects", root: "../" },
  { file: "experience/index.html", slug: "experience", root: "../" },
  { file: "education/index.html", slug: "education", root: "../" },
  { file: "contact/index.html", slug: "contact", root: "../" },
  { file: "terminal/index.html", slug: "terminal", root: "../", noindex: true },
  { file: "404.html", slug: null, root: new URL(SITE_URL).pathname, noindex: true },
];

const escapeAttr = (value) =>
  value.replace(/&(?!amp;|quot;|lt;|gt;|#)/g, "&amp;").replace(/"/g, "&quot;");

const pageUrl = (slug) => (slug ? `${SITE_URL}${slug}/` : SITE_URL);

function readMeta(html, file) {
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1];
  const description = html.match(/<meta name="description" content="([^"]*)">/)?.[1];
  if (!title || !description) {
    throw new Error(`${file}: needs a <title> and <meta name="description"> above the layout:head region`);
  }
  return { title, description };
}

// Applies a saved theme choice before first paint, so there is no flash.
const THEME_BOOT =
  "(function(){try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t;}catch(e){}})();";

function head(page, meta) {
  const r = page.root;
  const v = ASSET_VERSION;
  const lines = [
    `<meta name="author" content="Vedant Sawant">`,
    `<meta name="color-scheme" content="light dark">`,
    `<meta name="theme-color" content="${THEME_LIGHT}" media="(prefers-color-scheme: light)">`,
    `<meta name="theme-color" content="${THEME_DARK}" media="(prefers-color-scheme: dark)">`,
  ];
  if (page.noindex) {
    lines.push(`<meta name="robots" content="noindex">`);
  } else {
    const url = pageUrl(page.slug);
    const image = `${SITE_URL}site-assets/og-image.png`;
    lines.push(
      `<link rel="canonical" href="${url}">`,
      `<meta property="og:type" content="website">`,
      `<meta property="og:site_name" content="Vedant Sawant">`,
      `<meta property="og:locale" content="en_US">`,
      `<meta property="og:url" content="${url}">`,
      `<meta property="og:title" content="${escapeAttr(meta.title)}">`,
      `<meta property="og:description" content="${escapeAttr(meta.description)}">`,
      `<meta property="og:image" content="${image}">`,
      `<meta property="og:image:width" content="1200">`,
      `<meta property="og:image:height" content="630">`,
      `<meta property="og:image:alt" content="Vedant Sawant, software engineer">`,
      `<meta name="twitter:card" content="summary_large_image">`,
      `<meta name="twitter:title" content="${escapeAttr(meta.title)}">`,
      `<meta name="twitter:description" content="${escapeAttr(meta.description)}">`,
      `<meta name="twitter:image" content="${image}">`,
    );
  }
  lines.push(
    `<link rel="manifest" href="${r}site.webmanifest">`,
    `<link rel="icon" href="${r}site-assets/favicon.svg" type="image/svg+xml">`,
    `<link rel="icon" href="${r}site-assets/icons/icon-192.png" type="image/png" sizes="192x192">`,
    `<link rel="apple-touch-icon" href="${r}site-assets/icons/apple-touch-icon.png">`,
    `<link rel="preconnect" href="https://fonts.googleapis.com">`,
    `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>`,
    `<link rel="stylesheet" href="${FONTS}">`,
    `<link rel="stylesheet" href="${r}site-assets/site.css?v=${v}">`,
    `<script>${THEME_BOOT}</script>`,
  );
  return lines;
}

function navLink(page, item) {
  const current = page.slug === item.slug ? ' aria-current="page"' : "";
  const href = item.slug ? `${page.root}${item.slug}/` : page.root;
  return `<a href="${href}"${current}>${item.label}</a>`;
}

const resumeLink = (page, cls = "") =>
  `<a${cls ? ` class="${cls}"` : ""} href="${page.root}${RESUME}" target="_blank" rel="noopener">Resume</a>`;

function header(page) {
  return [
    `<a class="skip-link" href="#main">Skip to content</a>`,
    `<header class="site-header">`,
    `  <div class="wrap header-inner">`,
    `    <a class="brand" href="${page.root}"${page.slug === "" ? ' aria-current="page"' : ""}><span class="brand-mark" aria-hidden="true">VS</span><span class="brand-name">Vedant Sawant</span></a>`,
    `    <nav class="site-nav" aria-label="Main">`,
    ...NAV.map((item) => `      ${navLink(page, item)}`),
    `      ${resumeLink(page)}`,
    `    </nav>`,
    `    <button type="button" class="icon-button theme-toggle" aria-label="Switch color theme">${ICONS.sun}${ICONS.moon}</button>`,
    `    <button type="button" class="icon-button menu-toggle" aria-expanded="false" aria-controls="mobile-nav" aria-label="Open menu">${ICONS.menu}${ICONS.close}</button>`,
    `  </div>`,
    `  <nav id="mobile-nav" class="mobile-nav wrap" aria-label="Main" hidden>`,
    ...NAV.map((item) => `    ${navLink(page, item)}`),
    `    ${resumeLink(page)}`,
    `  </nav>`,
    `</header>`,
  ];
}

function footer(page) {
  return [
    `<footer class="site-footer">`,
    `  <div class="wrap footer-inner">`,
    `    <p class="footer-status"><span class="status-dot" aria-hidden="true"></span>San Francisco<span class="footer-clock" data-clock></span></p>`,
    `    <p class="footer-links">`,
    `      <a href="${LINKEDIN}" target="_blank" rel="noopener noreferrer">LinkedIn</a>`,
    `      <a href="${GITHUB}" target="_blank" rel="noopener noreferrer">GitHub</a>`,
    `      <a href="${page.root}${RESUME}" target="_blank" rel="noopener">Resume</a>`,
    `      <a class="footer-quiet" href="${page.root}terminal/" title="Open the terminal">&gt;_</a>`,
    `    </p>`,
    `    <p class="footer-copy">&copy; ${YEAR} Vedant Sawant</p>`,
    `  </div>`,
    `</footer>`,
  ];
}

const scripts = (page) => [`<script src="${page.root}site-assets/site.js?v=${ASSET_VERSION}" defer></script>`];

function replaceRegion(html, name, lines, file) {
  const re = new RegExp(`([ \\t]*)<!-- @layout:${name} -->[\\s\\S]*?<!-- /@layout:${name} -->`);
  const match = html.match(re);
  if (!match) throw new Error(`${file}: missing <!-- @layout:${name} --> region`);
  const indent = match[1];
  const body = lines.map((line) => indent + line).join("\n");
  return html.replace(re, () => `${indent}<!-- @layout:${name} -->\n${body}\n${indent}<!-- /@layout:${name} -->`);
}

const sitemap = () =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PAGES.filter((p) => !p.noindex)
    .map((p) => `  <url><loc>${pageUrl(p.slug)}</loc></url>`)
    .join("\n")}\n</urlset>\n`;

const robots = () => `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}sitemap.xml\n`;

const check = process.argv.includes("--check");
const stale = [];
const read = (file) => {
  try {
    return readFileSync(file, "utf8");
  } catch {
    return "";
  }
};

const outputs = PAGES.map((page) => {
  const file = join(ROOT, page.file);
  const html = readFileSync(file, "utf8");
  const meta = readMeta(html, page.file);
  let next = replaceRegion(html, "head", head(page, meta), page.file);
  next = replaceRegion(next, "header", header(page), page.file);
  next = replaceRegion(next, "footer", footer(page), page.file);
  next = replaceRegion(next, "scripts", scripts(page), page.file);
  return [file, next];
});
outputs.push([join(ROOT, "sitemap.xml"), sitemap()]);
outputs.push([join(ROOT, "robots.txt"), robots()]);

for (const [file, content] of outputs) {
  if (read(file) === content) continue;
  stale.push(file.slice(ROOT.length + 1));
  if (!check) writeFileSync(file, content);
}

if (check && stale.length) {
  console.error(`Out of date (run npm run layout): ${stale.join(", ")}`);
  process.exit(1);
}
console.log(stale.length ? `Updated: ${stale.join(", ")}` : "All pages up to date.");
