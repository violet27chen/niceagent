// GET /api/tools -> list tools (supports ?category=&q=&page=&pageSize=)
// Reads the bundled dataset from the deployed /data/links.json.
// Secrets are NEVER exposed here; only public catalog data is served.
import { pick } from '../../src/i18n.js';

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': '*',
      'cache-control': 'public, max-age=300'
    }
  });
}

function searchText(tool) {
  return [
    pick(tool.name, 'zh'), pick(tool.name, 'en'),
    pick(tool.description, 'zh'), pick(tool.description, 'en'),
    ...(pick(tool.tags, 'zh') || []), ...(pick(tool.tags, 'en') || [])
  ].join(' ').toLowerCase();
}

export async function onRequest({ url }) {
  try {
    const res = await fetch(new URL('/data/links.json', url.origin));
    if (!res.ok) return json({ error: 'dataset unavailable' }, 502);
    const dataset = await res.json();
    let tools = dataset.tools;

    const category = url.searchParams.get('category');
    const q = url.searchParams.get('q');
    const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10));
    const pageSize = Math.min(100, parseInt(url.searchParams.get('pageSize') || '24', 10));

    if (category) tools = tools.filter((t) => t.category === category);
    if (q) {
      const s = q.toLowerCase();
      tools = tools.filter((t) => searchText(t).includes(s));
    }

    const total = tools.length;
    const start = (page - 1) * pageSize;
    const items = tools.slice(start, start + pageSize);

    return json({ total, page, pageSize, data: items });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
}
