import { readFileSync, existsSync, readdirSync } from 'fs';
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

check(Boolean(iconLock.files['github.svg']), 'missing github.svg in icons-lock.json');
for (const file of readdirSync(join(root, 'public/icons'))) {
  if (!file.endsWith('.svg')) continue;
  const locked = iconLock.files[file];
  check(Boolean(locked) && sha256(readFileSync(join(root, 'public/icons', file))) === locked.sha256,
    `unlocked or modified icon: ${file}`);
}

const src = ['src/App.jsx', 'src/components/BrandIcon.jsx', 'src/components/ToolCard.jsx']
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

if (errors.length) {
  console.error('Check failed:\n - ' + errors.join('\n - '));
  process.exit(1);
}
const pages = 2 * (1 + data.categories.length + data.tools.length);
console.log(`Check passed: ${data.tools.length} tools, ${Object.keys(iconLock.files).length} official icons, ${data.categories.length} categories, ${pages} SSG pages, ${pages} sitemap URLs.`);
