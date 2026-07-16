import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { mkdirSync, writeFileSync, readFileSync } from 'fs';
import { dirname, join } from 'path';
import App from '../src/App.jsx';
import {
  DOMAIN,
  siteUrl,
  websiteJsonLd,
  faqJsonLd,
  collectionPageJsonLd,
  softwareAppJsonLd,
  buildSitemap
} from '../src/seo.js';

const data = JSON.parse(readFileSync(join(process.cwd(), 'data', 'links.json'), 'utf8'));

function doc({ title, description, jsonLd, bodyHtml, initial, canonical }) {
  const jsonLdStr = jsonLd
    .map((b) => `<script type="application/ld+json">${JSON.stringify(b)}</script>`)
    .join('\n');
  const initialJson = JSON.stringify(initial).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${title}</title>
<meta name="description" content="${description}" />
<link rel="canonical" href="${canonical}" />
<meta property="og:title" content="${title}" />
<meta property="og:description" content="${description}" />
<meta property="og:type" content="website" />
<meta property="og:url" content="${canonical}" />
<meta property="og:site_name" content="${data.site.name}" />
<meta name="twitter:card" content="summary_large_image" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="stylesheet" href="/assets/app.css" />
${jsonLdStr}
</head>
<body>
<div id="root">${bodyHtml}</div>
<script>window.__NICEAGENT__=${initialJson};</script>
<script type="module" src="/assets/app.js"></script>
</body>
</html>`;
}

function write(rel, html) {
  const full = join(distDir, rel);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, html, 'utf8');
}

let distDir = process.cwd() + '/dist';

export async function run(outDir) {
  distDir = outDir;

  // ---- Home ----
  {
    const initial = { data, view: { type: 'home' } };
    const body = renderToStaticMarkup(React.createElement(App, { initial }));
    const html = doc({
      title: `${data.site.name} - ${data.site.tagline}`,
      description: data.site.description,
      jsonLd: [websiteJsonLd(data.site), faqJsonLd()],
      bodyHtml: body,
      initial,
      canonical: siteUrl('/')
    });
    write('index.html', html);
  }

  // ---- Categories ----
  for (const c of data.categories) {
    const initial = { data, view: { type: 'category', id: c.id } };
    const body = renderToStaticMarkup(React.createElement(App, { initial }));
    const inCat = data.tools.filter((t) => t.category === c.id);
    const html = doc({
      title: `${c.name} - ${data.site.name}`,
      description: c.description,
      jsonLd: [collectionPageJsonLd(c, data.site, inCat)],
      bodyHtml: body,
      initial,
      canonical: siteUrl(`/category/${c.id}`)
    });
    write(`category/${c.id}/index.html`, html);
  }

  // ---- Tools ----
  for (const t of data.tools) {
    const initial = { data, view: { type: 'tool', id: t.id } };
    const body = renderToStaticMarkup(React.createElement(App, { initial }));
    const category = data.categories.find((c) => c.id === t.category);
    const html = doc({
      title: `${t.name} - ${data.site.name}`,
      description: t.description,
      jsonLd: [softwareAppJsonLd(t, data.site, category)],
      bodyHtml: body,
      initial,
      canonical: siteUrl(`/tool/${t.id}`)
    });
    write(`tool/${t.id}/index.html`, html);
  }

  // ---- Sitemap ----
  const sitemap = buildSitemap(data.site, data.categories, data.tools);
  write('sitemap.xml', sitemap);

  console.log(
    `Prerendered: 1 home + ${data.categories.length} categories + ${data.tools.length} tools + sitemap.xml`
  );
}
