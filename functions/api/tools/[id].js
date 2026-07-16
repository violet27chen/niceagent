// GET /api/tools/:id -> single tool detail

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': '*'
    }
  });
}

export async function onRequest({ url, params }) {
  try {
    const res = await fetch(new URL('/data/links.json', url.origin));
    if (!res.ok) return json({ error: 'dataset unavailable' }, 502);
    const dataset = await res.json();
    const tool = dataset.tools.find((t) => t.id === params.id);
    if (!tool) return json({ error: 'not found' }, 404);
    return json(tool);
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
}
