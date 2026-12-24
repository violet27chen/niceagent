// Generate llms.txt — a lightweight, plain-text index for AI answer engines
// (ChatGPT Search, Perplexity, Claude, etc.) that mirrors the live catalog.
import { readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { pick } from '../src/i18n.js';
import { DOMAIN, localizedUrl } from '../src/seo.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

export function buildLlmsTxt(data) {
  const lines = [
    `# ${pick(data.site.name, 'zh')} (niceagent)`,
    '',
    `> ${pick(data.site.description, 'zh')}`,
    '',
    `Primary site: ${DOMAIN}/`,
    `English: ${DOMAIN}/en/`,
    `Sitemap: ${DOMAIN}/sitemap.xml`,
    '',
    '## Categories',
    ''
  ];

  for (const c of data.categories) {
    lines.push(`- [${pick(c.name, 'zh')} / ${pick(c.name, 'en')}](${localizedUrl('zh', `/category/${c.id}`)}): ${pick(c.description, 'zh')}`);
  }

  for (const c of data.categories) {
    lines.push('', `## ${pick(c.name, 'zh')} / ${pick(c.name, 'en')}`, '');
    for (const t of data.tools.filter((x) => x.category === c.id)) {
      const zhName = pick(t.name, 'zh');
      const enName = pick(t.name, 'en');
      const desc = pick(t.description, 'zh').replace(/\s+/g, ' ');
      const label = zhName === enName ? zhName : `${zhName} / ${enName}`;
      lines.push(`- [${label}](${t.url}) — ${desc} (Pricing: ${t.pricing}; Directory: ${localizedUrl('zh', `/tool/${t.id}`)})`);
    }
  }

  lines.push('');
  return lines.join('\n');
}

export function run(outDir = join(root, 'dist')) {
  const data = JSON.parse(readFileSync(join(root, 'data/links.json'), 'utf8'));
  writeFileSync(join(outDir, 'llms.txt'), buildLlmsTxt(data), 'utf8');
}
