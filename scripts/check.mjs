import { readFileSync, existsSync, readdirSync, statSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { createHash } from 'crypto';
import { execFileSync } from 'child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(readFileSync(join(root, 'data/links.json'), 'utf8'));
const iconLock = JSON.parse(readFileSync(join(root, 'icons-lock.json'), 'utf8'));
const manifest = JSON.parse(readFileSync(join(root, 'public/manifest.json'), 'utf8'));
const prerender = readFileSync(join(root, 'scripts/prerender.jsx'), 'utf8');
const wranglerRaw = readFileSync(join(root, 'wrangler.jsonc'), 'utf8');
const wrangler = JSON.parse(wranglerRaw.replace(/^\s*\/\/.*$/gm, ''));
const errors = [];
const check = (cond, msg) => { if (!cond) errors.push(msg); };
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

check(iconLock.sourcePackage === '@lobehub/icons-static-svg' && iconLock.version === '1.107.0',
  'icons-lock.json source metadata mismatch');
check(Array.isArray(data.categories) && data.categories.length > 0, 'missing categories');
check(Array.isArray(data.tools) && data.tools.length > 0, 'missing tools');

const catIds = new Set(data.categories.map((c) => c.id));
const ids = new Set();
const urls = new Set();
const required = ['name', 'description', 'url', 'category', 'icon', 'tags', 'pricing'];
const pricingSet = new Set(['Free', 'Freemium', 'Paid', 'Trial']);

for (const t of data.tools) {
  for (const k of required) check(t[k] != null, `${t.id}: missing ${k}`);
  check(!ids.has(t.id), `duplicate id: ${t.id}`);
  ids.add(t.id);
  check(!urls.has(t.url), `duplicate url: ${t.url}`);
  urls.add(t.url);
  check(t.url.startsWith('https://'), `${t.id}: url must be https`);
  check(catIds.has(t.category), `${t.id}: unknown category ${t.category}`);
  check(pricingSet.has(t.pricing), `${t.id}: unknown pricing ${t.pricing}`);
  check(t.rating == null && t.reviews == null, `${t.id}: unverified rating/reviews must not exist`);
  for (const field of ['name', 'description']) {
    const v = t[field];
    check(typeof v === 'string' || (v && typeof v.zh === 'string' && typeof v.en === 'string'),
      `${t.id}: ${field} must be string or { zh, en }`);
  }
  const tags = t.tags;
  check(Array.isArray(tags) || (tags && Array.isArray(tags.zh) && Array.isArray(tags.en)),
    `${t.id}: tags must be string[] or { zh: string[], en: string[] }`);
  const file = `${t.icon.toLowerCase()}.svg`;
  const locked = iconLock.files[file];
  check(Boolean(locked), `${t.id}: icon ${file} is not in icons-lock.json`);
  if (locked) {
    const full = join(root, 'public/icons', file);
    check(existsSync(full) && sha256(readFileSync(full)) === locked.sha256,
      `${t.id}: icon ${file} hash mismatch with official source`);
  }
}

// Sponsored / featured placements: every icon must be an official locked SVG
// and every outbound link must carry explicit sponsored + nofollow disclosure.
const sponsors = data.site.sponsors || [];
const sponsorIds = new Set();
for (const s of sponsors) {
  for (const k of ['id', 'name', 'description', 'url', 'icon', 'label', 'rel']) {
    check(s[k] != null, `sponsor ${s.id}: missing ${k}`);
  }
  check(!sponsorIds.has(s.id), `duplicate sponsor id: ${s.id}`);
  sponsorIds.add(s.id);
  check(String(s.url).startsWith('https://'), `sponsor ${s.id}: url must be https`);
  const rel = String(s.rel || '').toLowerCase().split(/\s+/);
  check(rel.includes('sponsored') && rel.includes('nofollow'),
    `sponsor ${s.id}: rel must include sponsored and nofollow`);
  for (const field of ['name', 'description', 'label']) {
    const v = s[field];
    check(typeof v === 'string' || (v && typeof v.zh === 'string' && typeof v.en === 'string'),
      `sponsor ${s.id}: ${field} must be string or { zh, en }`);
  }
  const file = `${s.icon.toLowerCase()}.svg`;
  const locked = iconLock.files[file];
  check(Boolean(locked), `sponsor ${s.id}: icon ${file} is not in icons-lock.json`);
  if (locked) {
    const full = join(root, 'public/icons', file);
    check(existsSync(full) && sha256(readFileSync(full)) === locked.sha256,
      `sponsor ${s.id}: icon ${file} hash mismatch with official source`);
  }
}

check(Boolean(iconLock.files['github.svg']), 'missing github.svg in icons-lock.json');
for (const file of readdirSync(join(root, 'public/icons'))) {
  if (!file.endsWith('.svg')) continue;
  const raw = readFileSync(join(root, 'public/icons', file));
  check(!raw.includes(13), `CRLF in ${file}: line-ending rewrite breaks hash lock (see .gitattributes)`);
  const locked = iconLock.files[file];
  check(Boolean(locked) && sha256(raw) === locked.sha256,
    `unlocked or modified icon: ${file}`);
}

const src = ['src/App.jsx', 'src/components/BrandIcon.jsx', 'src/components/ToolCard.jsx', 'src/components/SponsorStrip.jsx']
  .map((p) => readFileSync(join(root, p), 'utf8')).join('\n');
check(!/unpkg\.com|jsdelivr\.net|cdnjs\.cloudflare\.com/.test(src), 'external icon CDN found in source');
check(!/AggregateRating/.test(readFileSync(join(root, 'src/seo.js'), 'utf8')), 'AggregateRating found in SEO');
check(manifest.theme_color === '#fbfbfc', 'manifest theme_color mismatch');
check(['single-page-application', '404-page', 'none'].includes(wrangler.assets?.not_found_handling),
  'wrangler.jsonc assets.not_found_handling must be one of single-page-application | 404-page | none');
check(wrangler.assets?.directory === 'dist', 'wrangler.jsonc assets.directory must be "dist"');
check((prerender.match(/apple-touch-icon/g) || []).length === 1, 'duplicate apple-touch-icon in prerender');
const fnDir = join(root, 'functions/api');
for (const rel of ['tools.js', 'categories.js', 'tools/[id].js']) {
  try {
    execFileSync(process.execPath, ['--check', join(fnDir, rel)], { stdio: 'pipe' });
  } catch {
    errors.push(`syntax error in functions/api/${rel}`);
  }
}
check(existsSync(join(root, '.agents/skills')), 'missing canonical .agents/skills');
check(!existsSync(join(root, '.claude/skills')), 'duplicate .claude/skills still present');


// Guard against regressions that broke production: removed data fields must never
// be read again, and immutable client assets must use content-hashed filenames.
const buildSrc = readFileSync(join(root, 'scripts/build.mjs'), 'utf8');
const headers = readFileSync(join(root, 'public/_headers'), 'utf8');
check(buildSrc.includes("entryNames: 'app-[hash]'"), 'client bundle must use content-hashed filenames');
check(/Cache-Control:\s*public, max-age=0, must-revalidate/.test(headers),
  'HTML/default routes must not be cached long-term');
check(/\/assets\/\*[\s\S]*?Cache-Control:\s*public, max-age=31536000, immutable/.test(headers),
  'hashed /assets/* must be immutable-cached');

// SEO invariants: discovery files, verification support, canonical/hreflang, 404.
const robots = readFileSync(join(root, 'public/robots.txt'), 'utf8');
const seoSrc = readFileSync(join(root, 'src/seo.js'), 'utf8');
check(/Sitemap:\s*https:\/\/niceagent\.cloud\/sitemap\.xml/.test(robots), 'robots.txt missing canonical Sitemap URL');
check(!/User-agent:\s*\*[\s\S]*?Disallow:\s*\/\s*$/m.test(robots), 'robots.txt blocks all crawlers');
check(wrangler.assets?.not_found_handling === '404-page' && existsSync(join(root, 'public/404.html')),
  '404-page handling and public/404.html required');
check(buildSrc.includes('generate-llms'), 'build must generate llms.txt');
check(prerender.includes('google-site-verification') && prerender.includes('msvalidate.01')
  && prerender.includes('baidu-site-verification'), 'missing search console verification meta support');
check(seoSrc.includes('<lastmod>'), 'sitemap must include lastmod');
const srcFiles = ['src', 'scripts/prerender.jsx'];
function walkFiles(p) {
  return statSync(p).isDirectory() ? readdirSync(p).flatMap((f) => walkFiles(join(p, f))) : [p];
}
for (const rel of srcFiles.flatMap((p) => walkFiles(join(root, p)))) {
  const content = readFileSync(rel, 'utf8');
  check(!/\.(rating|reviews)\b/.test(content), `removed rating/reviews field read in ${rel}`);
}

// If a build exists, ensure every HTML page references real hashed assets only.
const distDir = join(root, 'dist');
if (process.argv.includes('--dist')) {
  const indexHtml = readFileSync(join(distDir, 'index.html'), 'utf8');
  const refs = [...indexHtml.matchAll(/\/assets\/(app[^\s"']+?\.(?:js|css))/g)].map((m) => m[1]);
  check(refs.length === 2, 'index.html must reference hashed js and css');
  check(refs.every((r) => /^app-[A-Za-z0-9]+\.(js|css)$/.test(r) && existsSync(join(distDir, 'assets', r))),
    'index.html references unhashed or missing client assets');
  check(!existsSync(join(distDir, 'assets/app.js')), 'stale unhashed assets/app.js in dist');
  check(!/"rating"|"reviews"/.test(indexHtml), 'removed rating/reviews fields leaked into prerendered HTML');
  for (const s of sponsors) {
    check(indexHtml.includes(`href="${s.url}" target="_blank" rel="${s.rel}"`),
      `index.html missing disclosed sponsor link for ${s.id}`);
  }

  const expectedPages = 2 * (1 + data.categories.length + data.tools.length);
  const sitemap = readFileSync(join(distDir, 'sitemap.xml'), 'utf8');
  check((sitemap.match(/<loc>/g) || []).length === expectedPages, 'sitemap <loc> count mismatch');
  check((sitemap.match(/<lastmod>/g) || []).length === expectedPages, 'sitemap <lastmod> count mismatch');
  check((sitemap.match(/xhtml:link/g) || []).length === expectedPages * 3, 'sitemap hreflang alternates incomplete');
  check(readFileSync(join(distDir, 'robots.txt'), 'utf8').includes('Sitemap: https://niceagent.cloud/sitemap.xml'),
    'dist/robots.txt missing Sitemap directive');
  check(existsSync(join(distDir, '404.html')) && /noindex/.test(readFileSync(join(distDir, '404.html'), 'utf8')),
    'dist/404.html missing or indexable');
  const llms = readFileSync(join(distDir, 'llms.txt'), 'utf8');
  check(data.tools.every((t) => llms.includes(t.url)), 'llms.txt missing some tool URLs');

  for (const rel of walkFiles(distDir).filter((p) => p.endsWith('.html'))) {
    const html = readFileSync(rel, 'utf8');
    if (!rel.endsWith('404.html')) {
      check(/<link rel="canonical" href="https:\/\/niceagent\.cloud\//.test(html),
        `missing primary-domain canonical in ${rel}`);
      check(/hreflang="(zh-Hans|en|x-default)"/.test(html), `missing hreflang in ${rel}`);
      for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
        try { JSON.parse(m[1]); } catch { errors.push(`invalid JSON-LD in ${rel}`); }
      }
    }
  }
}

if (errors.length) {
  console.error('Check failed:\n - ' + errors.join('\n - '));
  process.exit(1);
}
const pages = 2 * (1 + data.categories.length + data.tools.length);
console.log(`Check passed: ${data.tools.length} tools, ${Object.keys(iconLock.files).length} official icons, ${data.categories.length} categories, ${sponsors.length} sponsors, ${pages} SSG pages, ${pages} sitemap URLs.`);
