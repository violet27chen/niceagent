// GET /api/categories -> all categories

function json(data) {
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': '*',
      'cache-control': 'public, max-age=600'
    }
  });
}

export async function onRequest({ url }) {
  const res = await fetch(new URL('/data/links.json', url.origin));
  if (!res.ok) return json({ error: 'dataset unavailable' }, 502);
  const dataset = await res.json();
  return json(dataset.categories);
}
