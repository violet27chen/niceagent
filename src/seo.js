// Pure SEO helpers: canonical URLs (always primary domain), JSON-LD builders,
// hreflang alternates, and sitemap generation. Used by the prerenderer (Node)
// and the client (only DOMAIN). No DOM access at module scope.

import { LOCALES, DEFAULT_LOCALE, pick, localizedPath } from './i18n.js';

export const DOMAIN = 'https://niceagent.cloud';

export const siteUrl = (path = '/') => DOMAIN + (path.startsWith('/') ? path : '/' + path);

// Fully-qualified URL for an application path in a given locale.
export const localizedUrl = (locale, appPath = '/') => siteUrl(localizedPath(locale, appPath));

// hreflang codes advertised in <link rel="alternate"> and sitemap alternates.
const HREFLANG = { zh: 'zh-Hans', en: 'en' };

// Build the alternate set for a locale-neutral application path.
// Returns [{ hreflang, href }] including an x-default pointing at the zh root.
export function altLinks(appPath = '/') {
  const links = LOCALES.map((loc) => ({
    hreflang: HREFLANG[loc] || loc,
    href: localizedUrl(loc, appPath)
  }));
  links.push({ hreflang: 'x-default', href: localizedUrl(DEFAULT_LOCALE, appPath) });
  return links;
}

export function organizationJsonLd(site, locale = DEFAULT_LOCALE) {
  const name = pick(site.name, locale);
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name,
    url: localizedUrl(locale, '/'),
    description: pick(site.description, locale),
    sameAs: [
      'https://github.com/violet27chen/niceagent'
    ],
    foundingDate: '2026',
    areaServed: {
      '@type': 'GeoCircle',
      geoMidpoint: {
        '@type': 'GeoCoordinates',
        latitude: 0,
        longitude: 0
      },
      geoRadius: '10000000'
    },
    knowsAbout: [
      'AI Agents',
      'Artificial Intelligence',
      'Machine Learning',
      'ChatGPT',
      'Claude',
      'DeepSeek',
      'AI Tools',
      'Productivity Software'
    ]
  };
}

export function websiteJsonLd(site, locale = DEFAULT_LOCALE) {
  const name = pick(site.name, locale);
  const url = localizedUrl(locale, '/');
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name,
    url,
    inLanguage: locale === 'en' ? 'en' : 'zh-Hans',
    description: pick(site.description, locale),
    potentialAction: {
      '@type': 'SearchAction',
      target: `${url}?q={search_term_string}`,
      'query-input': 'required name=search_term_string'
    },
    about: {
      '@type': 'Thing',
      name: 'AI Agents',
      description: 'Artificial Intelligence Agents and Tools Directory'
    },
    audience: {
      '@type': 'Audience',
      audienceType: 'Developers, Content Creators, AI Researchers, Productivity Seekers'
    },
    keywords: [
      'AI agents',
      'AI tools',
      'ChatGPT alternatives',
      'Claude alternatives',
      'AI coding assistants',
      'AI writing tools',
      'AI image generation',
      'DeepSeek',
      'Kimi',
      'AI productivity'
    ]
  };
}

export function faqJsonLd(locale = DEFAULT_LOCALE) {
  const sets = {
    zh: [
      {
        q: 'niceagent（好用的智能体）是什么？',
        a: 'niceagent 是一个全球 AI Agent 产品导航站，按编程、写作、图像、视频、办公、设计与 API 中转聚合等场景分类收录正在活跃运营的 AI 工具，帮助你快速发现并直达合适的产品。'
      },
      {
        q: 'niceagent 上的工具都是真实的吗？',
        a: '是的。站内收录的工具均为 2026 年仍在运营的真实产品，每条都附有原创中文简介、官网链接与定价模式，方便你横向对比。'
      },
      {
        q: '如何按场景查找 AI 工具？',
        a: '使用左侧分类导航切换编程助手、内容创作、图像生成、视频制作、办公效率、设计工具与 API 中转聚合等分类，或在顶部搜索框输入名称、描述或标签实时筛选。'
      },
      {
        q: 'niceagent 会收录国产大模型工具吗？',
        a: '会。除国际产品外，niceagent 也收录了 DeepSeek、Kimi、腾讯元宝、可灵 Kling、海螺 AI 等国产 AI 工具，覆盖中英文用户的不同需求。'
      },
      {
        q: '有哪些免费的 AI 编程助手？',
        a: 'niceagent 收录了多个免费或 Freemium 模式的 AI 编程助手，如 GitHub Copilot、Cursor、Claude Code 与 Devin 等，它们支持代码补全、重构、调试等功能。'
      },
      {
        q: '如何选择适合的 AI 写作工具？',
        a: '根据使用场景选择：长文写作推荐 Claude、ChatGPT；多语言与中文内容推荐 Qwen、智谱清言；文档整理推荐 Notion AI、DeepL。niceagent 提供按场景分类的工具简介与定价信息。'
      },
      {
        q: 'AI 图像生成工具有哪些？',
        a: '主流工具包括 Midjourney、DALL-E 3、Stable Diffusion、Ideogram 等。niceagent 按功能分类收录，并提供官网入口与定价模式。'
      },
      {
        q: '有哪些好用的 AI API 中转与聚合平台？',
        a: '常见选择包括 OpenRouter、AIHubMix、硅基流动 SiliconFlow、ModelScope 魔搭与 New API，它们通过 OpenAI 兼容接口统一接入多家模型；本站也收录了作者开源的 Codex Pro API 与 27c API，便于自建部署。'
      },
      {
        q: '什么是 AI Agent？',
        a: 'AI Agent（智能体）是能够自主感知环境、推理决策并执行任务的 AI 系统。相比传统 AI 工具，AI Agent 具备更强的自主性和多步骤任务处理能力。'
      }
    ],
    en: [
      {
        q: 'What is niceagent?',
        a: 'niceagent is a global AI agent directory. It lists live, real-world AI tools organized by use case — coding, writing, image, video, productivity, design and API gateways — so you can discover and jump straight to the right product.'
      },
      {
        q: 'Are the tools on niceagent real?',
        a: 'Yes. Every tool listed is a real product still operating in 2026, with an original description, official link and pricing model so you can compare them side by side.'
      },
      {
        q: 'How do I find AI tools by use case?',
        a: 'Use the category sidebar to switch between coding assistants, content creation, image generation, video, productivity, design tools and API gateways, or type a name, description or tag in the search box to filter in real time.'
      },
      {
        q: 'Does niceagent include Chinese AI models?',
        a: 'Yes. Alongside international products, niceagent lists Chinese AI tools such as DeepSeek, Kimi, Tencent Yuanbao, Kling (可灵) and Hailuo (海螺 AI), covering the needs of both Chinese and English users.'
      },
      {
        q: 'What are some free AI coding assistants?',
        a: 'niceagent lists several free or freemium AI coding assistants including GitHub Copilot, Cursor, Claude Code and Devin, which support code completion, refactoring, and debugging.'
      },
      {
        q: 'How do I choose the right AI writing tool?',
        a: 'Choose based on use case: for long-form writing try Claude or ChatGPT; for multilingual and Chinese content try Qwen or Qingyan; for documents try Notion AI or DeepL. niceagent provides scene-based descriptions and pricing models.'
      },
      {
        q: 'What AI image generation tools are available?',
        a: 'Popular tools include Midjourney, DALL-E 3, Stable Diffusion, Ideogram, and others. niceagent categorizes them by function and provides official links and pricing models.'
      },
      {
        q: 'Which AI API gateways and model aggregators are worth using?',
        a: 'Popular options include OpenRouter, AIHubMix, SiliconFlow, ModelScope and New API, which expose multiple providers through an OpenAI-compatible endpoint. The directory also lists the author\'s open-source Codex Pro API and 27c API for self-hosting.'
      },
      {
        q: 'What is an AI Agent?',
        a: 'An AI Agent is an AI system that can autonomously perceive its environment, reason, make decisions, and execute tasks. Compared to traditional AI tools, AI Agents have stronger autonomy and multi-step task processing capabilities.'
      }
    ]
  };
  const qa = sets[locale] || sets[DEFAULT_LOCALE];
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: locale === 'en' ? 'en' : 'zh-Hans',
    mainEntity: qa.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a }
    }))
  };
}

export function collectionPageJsonLd(category, site, tools, locale = DEFAULT_LOCALE) {
  const siteName = pick(site.name, locale);
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `${pick(category.name, locale)} - ${siteName}`,
    description: pick(category.description, locale),
    url: localizedUrl(locale, `/category/${category.id}`),
    inLanguage: locale === 'en' ? 'en' : 'zh-Hans',
    isPartOf: { '@type': 'WebSite', name: siteName, url: localizedUrl(locale, '/') },
    hasPart: tools.map((tool) => ({
      '@type': 'SoftwareApplication',
      name: pick(tool.name, locale),
      url: localizedUrl(locale, `/tool/${tool.id}`),
      applicationCategory: 'AIApplication',
      operatingSystem: 'Web'
    }))
  };
}

export function breadcrumbListJsonLd(items, locale = DEFAULT_LOCALE) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: localizedUrl(locale, item.path)
    }))
  };
}

export function softwareAppJsonLd(tool, site, category, locale = DEFAULT_LOCALE) {
  const map = { Free: 'Free', Freemium: 'Freemium', Paid: 'Paid', Trial: 'FreeTrial' };
  const tags = pick(tool.tags, locale) || [];
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: pick(tool.name, locale),
    description: pick(tool.description, locale),
    url: tool.url,
    sameAs: tool.url,
    inLanguage: locale === 'en' ? 'en' : 'zh-Hans',
    applicationCategory: 'AIApplication',
    operatingSystem: 'Web',
    applicationSubCategory: category ? pick(category.name, locale) : 'AI Tool',
    keywords: tags.join(', '),
    offers: {
      '@type': 'Offer',
      ...(tool.pricing === 'Free' ? { price: '0' } : {}),
      priceCurrency: 'USD',
      description: map[tool.pricing] || tool.pricing
    },
    about: category ? pick(category.name, locale) : undefined,
    featureList: tags.slice(0, 5).map(tag => ({
      '@type': 'PropertyValue',
      name: tag
    })),
    audience: {
      '@type': 'Audience',
      audienceType: 'AI Tool Users, Developers, Content Creators'
    },
    teaches: tags.slice(0, 3).map(tag => ({
      '@type': 'DefinedTerm',
      name: tag,
      inDefinedTermSet: 'AI Tools'
    }))
  };
}

// Sitemap with per-URL hreflang alternates. Each application path emits one
// <url> per locale, and every <url> advertises the full alternate set.
export function buildSitemap(site, categories, tools, lastmod = new Date().toISOString().slice(0, 10)) {
  const appPaths = [
    { path: '/', changefreq: 'daily', priority: '1.0' },
    ...categories.map((c) => ({ path: `/category/${c.id}`, changefreq: 'weekly', priority: '0.8' })),
    ...tools.map((tl) => ({ path: `/tool/${tl.id}`, changefreq: 'weekly', priority: '0.6' }))
  ];

  const blocks = [];
  for (const { path, changefreq, priority } of appPaths) {
    const alts = altLinks(path)
      .map((a) => `    <xhtml:link rel="alternate" hreflang="${a.hreflang}" href="${a.href}"/>`)
      .join('\n');
    for (const loc of LOCALES) {
      blocks.push(
        `  <url>\n    <loc>${localizedUrl(loc, path)}</loc>\n    <lastmod>${lastmod}</lastmod>\n${alts}\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`
      );
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${blocks.join('\n')}\n</urlset>\n`;
}
