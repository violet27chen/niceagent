// Data-loading module with a single source switch (spec section 6).
//   USE_API = false -> read from the embedded JSON (window.__NICEAGENT__.data)
//   USE_API = true  -> read from the Cloudflare Pages Function /api/* endpoints
// Components never change: they just call loadData() / loadCategories().
export const USE_API = false;

const API_BASE = '/api';

function embedded() {
  // Injected at build time by the prerenderer (see scripts/prerender.jsx).
  return (typeof window !== 'undefined' && window.__NICEAGENT__ && window.__NICEAGENT__.data) || null;
}

export async function loadData() {
  if (USE_API) {
    const res = await fetch(`${API_BASE}/tools`);
    if (!res.ok) throw new Error('Failed to load tools');
    const json = await res.json();
    return json.data || json;
  }
  return embedded();
}

export async function loadCategories() {
  if (USE_API) {
    const res = await fetch(`${API_BASE}/categories`);
    if (!res.ok) throw new Error('Failed to load categories');
    return res.json();
  }
  const data = embedded();
  return data ? data.categories : [];
}

export async function loadTool(id) {
  if (USE_API) {
    const res = await fetch(`${API_BASE}/tools/${encodeURIComponent(id)}`);
    if (!res.ok) throw new Error('Failed to load tool');
    return res.json();
  }
  const data = embedded();
  return data ? data.tools.find((t) => t.id === id) || null : null;
}
