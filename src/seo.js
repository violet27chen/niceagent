// Pure SEO helpers: canonical URLs (always primary domain), JSON-LD builders,
// and sitemap generation. Used by the prerenderer (Node) — no DOM access.

export const DOMAIN = 'https://niceagent.cloud';

export const siteUrl = (path = '/') => DOMAIN + (path.startsWith('/') ? path : '/' + path);

export function websiteJsonLd(site) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: site.name,
    url: DOMAIN,
    description: site.description,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${DOMAIN}/?q={search_term_string}`,
      'query-input': 'required name=search_term_string'
    }
  };
}

export function faqJsonLd() {
  const qa = [
    {
      q: 'NiceAgent 是什么？',
      a: 'NiceAgent 是一个全球 AI Agent 产品导航站，按编程、写作、图像、视频、办公、设计等场景分类收录正在活跃运营的 AI 工具，帮助你快速发现并直达合适的产品。'
    },
    {
      q: 'NiceAgent 上的工具都是真实的吗？',
      a: '是的。站内收录的工具均为 2026 年仍在运营的真实产品，每条都附有原创中文简介、官网链接、定价模式与用户评分，方便你横向对比。'
    },
    {
      q: '如何按场景查找 AI 工具？',
      a: '使用左侧分类导航切换编程助手、内容创作、图像生成、视频制作、办公效率与设计工具等分类，或在顶部搜索框输入名称、描述或标签实时筛选。'
    },
    {
      q: 'NiceAgent 会推荐国产大模型工具吗？',
      a: '会。除国际产品外，NiceAgent 也收录了 DeepSeek、Kimi、腾讯元宝、可灵、海螺等国产 AI 工具，覆盖中英文用户的不同需求。'
    }
  ];
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: qa.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a }
    }))
  };
}

export function collectionPageJsonLd(category, site, tools) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `${category.name} - ${site.name}`,
    description: category.description,
    url: siteUrl(`/category/${category.id}`),
    isPartOf: { '@type': 'WebSite', name: site.name, url: DOMAIN },
    hasPart: tools.map((t) => ({
      '@type': 'SoftwareApplication',
      name: t.name,
      url: siteUrl(`/tool/${t.id}`),
      applicationCategory: 'AIApplication',
      operatingSystem: 'Web'
    }))
  };
}

export function softwareAppJsonLd(tool, site, category) {
  const map = {
    Free: 'Free', Freemium: 'Freemium', Paid: 'Paid', Trial: 'FreeTrial'
  };
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: tool.name,
    description: tool.description,
    url: tool.url,
    sameAs: tool.url,
    applicationCategory: 'AIApplication',
    operatingSystem: 'Web',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
      description: map[tool.pricing] || tool.pricing
    },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: tool.rating,
      ratingCount: tool.reviews,
      bestRating: 5
    },
    about: category ? category.name : undefined
  };
}

export function buildSitemap(site, categories, tools) {
  const urls = [];
  urls.push({ loc: siteUrl('/'), changefreq: 'daily', priority: '1.0' });
  for (const c of categories) {
    urls.push({ loc: siteUrl(`/category/${c.id}`), changefreq: 'weekly', priority: '0.8' });
  }
  for (const t of tools) {
    urls.push({ loc: siteUrl(`/tool/${t.id}`), changefreq: 'weekly', priority: '0.6' });
  }
  const body = urls
    .map((u) => `  <url>\n    <loc>${u.loc}</loc>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}
