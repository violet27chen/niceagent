import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { mkdirSync, writeFileSync, readFileSync } from 'fs';
import { dirname, join } from 'path';
import App from '../src/App.jsx';
import { LOCALES, DEFAULT_LOCALE, pick, localizedPath } from '../src/i18n.js';
import {
  siteUrl,
  localizedUrl,
  altLinks,
  organizationJsonLd,
  websiteJsonLd,
  faqJsonLd,
  breadcrumbListJsonLd,
  collectionPageJsonLd,
  softwareAppJsonLd,
  buildSitemap
} from '../src/seo.js';

const data = JSON.parse(readFileSync(join(process.cwd(), 'data', 'links.json'), 'utf8'));

const htmlLang = (locale) => (locale === 'en' ? 'en' : 'zh-Hans');

// First-visit language redirect. Runs before hydration on every page. If the
// visitor has not chosen a language yet, and their browser prefers the *other*
// locale, send them to the equivalent URL once. Choice is remembered so it
// never fights the language switcher afterwards.
function redirectScript(locale) {
  return `(function(){try{var K='na_lang';var cur=${JSON.stringify(locale)};` +
    `var stored=localStorage.getItem(K);if(stored){return;}` +
    `var langs=navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||''];` +
    `var want='zh';for(var i=0;i<langs.length;i++){var l=String(langs[i]).toLowerCase();` +
    `if(l.indexOf('zh')===0){want='zh';break;}if(l.indexOf('en')===0){want='en';break;}}` +
    `if(want===cur){localStorage.setItem(K,cur);return;}` +
    `localStorage.setItem(K,want);var p=location.pathname;` +
    `var app=(p==='/en'||p==='/en/')?'/':(p.indexOf('/en/')===0?p.slice(3):p);` +
    `var target=want==='en'?(app==='/'?'/en/':'/en'+app):app;` +
    `if(target!==p){location.replace(target+location.search+location.hash);}` +
    `}catch(e){}})();`;
}

function doc({ locale, title, description, jsonLd, bodyHtml, initial, canonical, appPath, siteName, assets }) {
  const jsonLdStr = jsonLd
    .map((b) => `<script type="application/ld+json">${JSON.stringify(b)}</script>`)
    .join('\n');
  const initialJson = JSON.stringify(initial).replace(/</g, '\\u003c');
  const alternates = altLinks(appPath)
    .map((a) => `<link rel="alternate" hreflang="${a.hreflang}" href="${a.href}" />`)
    .join('\n');
  const ogLocale = locale === 'en' ? 'en_US' : 'zh_CN';
  const ogAlt = locale === 'en' ? 'zh_CN' : 'en_US';
  // Optional ownership-verification tokens: populate data/site.verification
  // (google / bing / baidu) after obtaining tokens from each webmaster console.
  const ver = initial.data.site?.verification || {};
  const esc = (s) => String(s).replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const verificationTags = [
    ver.google && `<meta name="google-site-verification" content="${esc(ver.google)}" />`,
    ver.bing && `<meta name="msvalidate.01" content="${esc(ver.bing)}" />`,
    ver.baidu && `<meta name="baidu-site-verification" content="${esc(ver.baidu)}" />`
  ].filter(Boolean).join('\n');
  return `<!doctype html>
<html lang="${htmlLang(locale)}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${title}</title>
<meta name="description" content="${description}" />
<link rel="canonical" href="${canonical}" />
${alternates}
<meta property="og:title" content="${title}" />
<meta property="og:description" content="${description}" />
<meta property="og:type" content="website" />
<meta property="og:url" content="${canonical}" />
<meta property="og:site_name" content="${siteName}" />
<meta property="og:locale" content="${ogLocale}" />
<meta property="og:locale:alternate" content="${ogAlt}" />
<meta property="og:image" content="https://niceagent.cloud/icon.png" />
<meta property="og:image:width" content="512" />
<meta property="og:image:height" content="512" />
<meta property="og:image:alt" content="${siteName} - AI Agent Directory" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${title}" />
<meta name="twitter:description" content="${description}" />
<meta name="twitter:image" content="https://niceagent.cloud/icon.png" />
<meta name="twitter:image:alt" content="${siteName} - AI Agent Directory" />
<meta name="twitter:site" content="@niceagent" />
<link rel="icon" href="/icon.png" type="image/png" sizes="512x512" />
<link rel="apple-touch-icon" href="/icon.png" sizes="512x512" />
<link rel="manifest" href="/manifest.json" />
<meta name="theme-color" content="#fbfbfc" />
${verificationTags}
<meta name="ai-agent" content="niceagent - AI Agent Directory" />
<meta name="ai-topic" content="AI Agents, AI Tools, Artificial Intelligence" />
<meta name="ai-category" content="${appPath === '/' ? 'AI Directory' : (appPath.startsWith('/category/') ? 'AI Category' : 'AI Tool')}" />
<meta name="ai-language" content="${locale === 'en' ? 'English' : 'Chinese'}" />
<meta name="ai-crawl-delay" content="1" />
<link rel="stylesheet" href="/assets/${assets.css}" />
<script>${redirectScript(locale)}</script>
${jsonLdStr}
</head>
<body>
<div id="root">${bodyHtml}</div>
<script>window.__NICEAGENT__=${initialJson};</script>
<script type="module" src="/assets/${assets.js}"></script>
</body>
</html>`;
}

function write(rel, html) {
  const full = join(distDir, rel);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, html, 'utf8');
}

// Where a localized app path is written on disk.
//   zh "/"                 -> index.html
//   en "/"                 -> en/index.html
//   zh "/category/coding"  -> category/coding/index.html
//   en "/category/coding"  -> en/category/coding/index.html
function outFile(locale, appPath) {
  const p = localizedPath(locale, appPath);
  const clean = p.replace(/^\/+|\/+$/g, '');
  return clean ? `${clean}/index.html` : 'index.html';
}

let distDir = process.cwd() + '/dist';

export async function run(outDir, assets = { js: 'app.js', css: 'app.css' }) {
  distDir = outDir;
  let pages = 0;

  for (const locale of LOCALES) {
    const siteName = pick(data.site.name, locale);

    // ---- Home ----
    {
      const initial = { data, locale, view: { type: 'home' } };
      const body = renderToStaticMarkup(React.createElement(App, { initial }));
      const html = doc({
        locale,
        title: `${siteName} - ${pick(data.site.tagline, locale)}`,
        description: pick(data.site.description, locale),
        jsonLd: [organizationJsonLd(data.site, locale), websiteJsonLd(data.site, locale), faqJsonLd(locale)],
        bodyHtml: body,
        initial,
        canonical: localizedUrl(locale, '/'),
        appPath: '/',
        siteName,
        assets
      });
      write(outFile(locale, '/'), html);
      pages++;
    }

    // ---- Categories ----
    for (const c of data.categories) {
      const initial = { data, locale, view: { type: 'category', id: c.id } };
      const body = renderToStaticMarkup(React.createElement(App, { initial }));
      const inCat = data.tools.filter((t) => t.category === c.id);
      const html = doc({
        locale,
        title: `${pick(c.name, locale)} - ${siteName}`,
        description: pick(c.description, locale),
        jsonLd: [
          breadcrumbListJsonLd([
            { name: siteName, path: '/' },
            { name: pick(c.name, locale), path: `/category/${c.id}` }
          ], locale),
          collectionPageJsonLd(c, data.site, inCat, locale)
        ],
        bodyHtml: body,
        initial,
        canonical: localizedUrl(locale, `/category/${c.id}`),
        appPath: `/category/${c.id}`,
        siteName,
        assets
      });
      write(outFile(locale, `/category/${c.id}`), html);
      pages++;
    }

    // ---- Tools ----
    for (const t of data.tools) {
      const initial = { data, locale, view: { type: 'tool', id: t.id } };
      const body = renderToStaticMarkup(React.createElement(App, { initial }));
      const category = data.categories.find((c) => c.id === t.category);
      const html = doc({
        locale,
        title: `${pick(t.name, locale)} - ${siteName}`,
        description: pick(t.description, locale),
        jsonLd: [
          breadcrumbListJsonLd([
            { name: siteName, path: '/' },
            { name: category ? pick(category.name, locale) : 'AI Tools', path: category ? `/category/${category.id}` : '/' },
            { name: pick(t.name, locale), path: `/tool/${t.id}` }
          ], locale),
          softwareAppJsonLd(t, data.site, category, locale)
        ],
        bodyHtml: body,
        initial,
        canonical: localizedUrl(locale, `/tool/${t.id}`),
        appPath: `/tool/${t.id}`,
        siteName,
        assets
      });
      write(outFile(locale, `/tool/${t.id}`), html);
      pages++;
    }
  }

  // ---- Sitemap (bilingual, with hreflang alternates) ----
  const sitemap = buildSitemap(data.site, data.categories, data.tools);
  write('sitemap.xml', sitemap);

  const perLocale = 1 + data.categories.length + data.tools.length;
  console.log(
    `Prerendered ${pages} pages (${LOCALES.length} locales x ${perLocale}) + sitemap.xml`
  );
}
