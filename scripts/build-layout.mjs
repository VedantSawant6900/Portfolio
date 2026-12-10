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
const ASSET_VERSION = "27";
const THEME_COLOR = "#080c16";
const YEAR = 2026;

const LINKEDIN = "https://www.linkedin.com/in/vedantsawant6900/";
const GITHUB = "https://github.com/VedantSawant6900";

const svg = (cls, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="${cls}">${body}</svg>`;

const ICONS = {
  home: svg("lucide lucide-house h-4 w-4", '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"></path><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>'),
  experience: svg("lucide lucide-briefcase h-4 w-4", '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path><rect width="20" height="14" x="2" y="6" rx="2"></rect>'),
  projects: svg("lucide lucide-code h-4 w-4", '<polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline>'),
  certifications: svg("lucide lucide-file-text h-4 w-4", '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"></path><path d="M14 2v4a2 2 0 0 0 2 2h4"></path><path d="M10 9H8"></path><path d="M16 13H8"></path><path d="M16 17H8"></path>'),
  education: svg("lucide lucide-graduation-cap h-4 w-4", '<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"></path><path d="M22 10v6"></path><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"></path>'),
  contact: svg("lucide lucide-mail h-4 w-4", '<rect width="20" height="16" x="2" y="4" rx="2"></rect><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path>'),
  menu: svg("icon-menu h-5 w-5", '<line x1="4" x2="20" y1="6" y2="6"></line><line x1="4" x2="20" y1="12" y2="12"></line><line x1="4" x2="20" y1="18" y2="18"></line>'),
  close: svg("icon-close h-5 w-5", '<path d="M18 6 6 18"></path><path d="m6 6 12 12"></path>'),
  linkedin: svg("h-4 w-4", '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path><rect width="4" height="12" x="2" y="9"></rect><circle cx="4" cy="4" r="2"></circle>'),
  github: svg("h-4 w-4", '<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"></path><path d="M9 18c-4.51 2-5-2-7-2"></path>'),
};

const NAV = [
  { slug: "", label: "Home", icon: "home" },
  { slug: "experience", label: "Experience", icon: "experience" },
  { slug: "projects", label: "Projects", icon: "projects" },
  { slug: "certifications", label: "Certifications", icon: "certifications" },
  { slug: "education", label: "Education", icon: "education" },
  { slug: "contact", label: "Contact", icon: "contact" },
];

// root: how the page reaches the site root. The 404 page can be served at any
// depth, so it links from the deployed site's absolute path instead.
const PAGES = [
  { file: "index.html", slug: "", root: "./" },
  { file: "experience/index.html", slug: "experience", root: "../" },
  { file: "projects/index.html", slug: "projects", root: "../" },
  { file: "certifications/index.html", slug: "certifications", root: "../" },
  { file: "education/index.html", slug: "education", root: "../" },
  { file: "contact/index.html", slug: "contact", root: "../" },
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

function head(page, meta) {
  const r = page.root;
  const v = ASSET_VERSION;
  const lines = [
    `<meta name="author" content="Vedant Sawant">`,
    `<meta name="theme-color" content="${THEME_COLOR}">`,
  ];
  if (page.noindex) {
    lines.push(`<meta name="robots" content="noindex">`);
  } else {
    const url = pageUrl(page.slug);
    const image = `${SITE_URL}site-assets/og-image.png`;
    lines.push(
      `<link rel="canonical" href="${url}">`,
      `<meta property="og:type" content="website">`,
      `<meta property="og:site_name" content="Vedant Sawant Portfolio">`,
      `<meta property="og:locale" content="en_US">`,
      `<meta property="og:url" content="${url}">`,
      `<meta property="og:title" content="${escapeAttr(meta.title)}">`,
      `<meta property="og:description" content="${escapeAttr(meta.description)}">`,
      `<meta property="og:image" content="${image}">`,
      `<meta property="og:image:width" content="1200">`,
      `<meta property="og:image:height" content="630">`,
      `<meta property="og:image:alt" content="Vedant Sawant, Software Engineer: LLM, Data &amp; Backend">`,
      `<meta name="twitter:card" content="summary_large_image">`,
      `<meta name="twitter:title" content="${escapeAttr(meta.title)}">`,
      `<meta name="twitter:description" content="${escapeAttr(meta.description)}">`,
      `<meta name="twitter:image" content="${image}">`,
    );
  }
  lines.push(
    `<link rel="manifest" href="${r}site.webmanifest">`,
    `<link rel="icon" href="${r}site-assets/vs-avatar.svg" type="image/svg+xml">`,
    `<link rel="icon" href="${r}site-assets/icons/icon-192.png" type="image/png" sizes="192x192">`,
    `<link rel="apple-touch-icon" href="${r}site-assets/icons/apple-touch-icon.png">`,
    `<link rel="preload" href="${r}site-assets/fonts/inter-latin-var.woff2" as="font" type="font/woff2" crossorigin>`,
    `<link rel="stylesheet" href="${r}site-assets/base.css?v=${v}">`,
    `<link rel="stylesheet" href="${r}site-assets/vedant-home-overrides.css?v=${v}">`,
  );
  return lines;
}

function navLink(page, item, variant) {
  const active = page.slug === item.slug;
  const href = `${page.root}${item.slug}` || "./";
  const current = active ? ' aria-current="page"' : "";
  if (variant === "mobile") {
    return `<a class="mobile-nav-link${active ? " is-active" : ""}" href="${href}"${current}>${ICONS[item.icon]}<span>${item.label}</span></a>`;
  }
  const tone = active
    ? "bg-primary/10 text-primary"
    : "text-muted-foreground hover:text-foreground hover:bg-muted/50";
  return `<a title="${item.label}" aria-label="${item.label}" class="inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-smooth ${tone}" href="${href}"${current}>${ICONS[item.icon]}<span class="hidden lg:inline">${item.label}</span></a>`;
}

function header(page) {
  return [
    `<a class="skip-link" href="#main">Skip to content</a>`,
    `<header class="site-header sticky top-0 z-50 w-full border-b border-border/20 bg-background/40 backdrop-blur-xl supports-[backdrop-filter]:bg-background/20">`,
    `  <div class="container flex h-16 items-center justify-between">`,
    `    <a class="text-xl font-bold hover:text-primary transition-colors" href="${page.root}">Vedant Sawant</a>`,
    `    <nav class="hidden md:flex items-center gap-1" aria-label="Main">`,
    ...NAV.map((item) => `      ${navLink(page, item, "desktop")}`),
    `    </nav>`,
    `    <a class="header-resume" href="${page.root}site-assets/Vedant_Sawant_Resume.pdf" target="_blank" rel="noopener">Resume</a>`,
    `    <button type="button" class="mobile-nav-toggle" aria-expanded="false" aria-controls="mobile-nav" aria-label="Open menu">${ICONS.menu}${ICONS.close}</button>`,
    `  </div>`,
    `  <nav id="mobile-nav" class="mobile-nav" aria-label="Main" hidden>`,
    ...NAV.map((item) => `    ${navLink(page, item, "mobile")}`),
    `    <a class="mobile-nav-link mobile-nav-resume" href="${page.root}site-assets/Vedant_Sawant_Resume.pdf" target="_blank" rel="noopener">${ICONS.certifications}<span>Resume (PDF)</span></a>`,
    `  </nav>`,
    `</header>`,
  ];
}

function footer(page) {
  const link = (href, label, icon, external) =>
    `    <a href="${href}"${external ? ' target="_blank" rel="noopener noreferrer"' : ""} aria-label="${label}" class="inline-flex items-center justify-center rounded-md h-10 w-10 text-muted-foreground hover:text-primary transition-colors">${icon}</a>`;
  return [
    `<footer class="border-t border-border/20 mt-20 py-8">`,
    `  <div class="container flex flex-col md:flex-row items-center justify-between gap-4">`,
    `    <p class="text-muted-foreground text-sm">&copy; ${YEAR} Vedant Sawant</p>`,
    `    <div class="flex gap-2">`,
    link(LINKEDIN, "LinkedIn", ICONS.linkedin, true),
    link(GITHUB, "GitHub", ICONS.github, true),
    link(`${page.root}contact`, "Contact", ICONS.contact, false),
    `    </div>`,
    `  </div>`,
    `</footer>`,
  ];
}

const scripts = (page) => [`<script src="${page.root}portfolio.js?v=${ASSET_VERSION}" defer></script>`];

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
