// Bilingual (zh / en) i18n utilities — shared by the SSG prerenderer (Node)
// and the client bundle. No DOM access at module scope so it is import-safe
// in both environments.
//
// URL strategy: Chinese lives at the site root ("/"), English lives under
// "/en/". Every localized field in data/links.json is either a plain string
// or a { zh, en } object (arrays for tags); pick() resolves them uniformly.

export const LOCALES = ['zh', 'en'];
export const DEFAULT_LOCALE = 'zh';

// ---- UI copy dictionary -----------------------------------------------------
export const STRINGS = {
  zh: {
    all: '全部',
    allTools: '全部工具',
    heroTitle: '发现最好的 AI 工具',
    heroSubTpl: '按场景浏览全球 AI Agent 与智能工具，共 {count} 款真实在运营的产品。',
    countUnitPre: '共 ',
    countUnitPost: ' 款',
    searchPlaceholder: '搜索工具、描述或标签…',
    searchAria: '搜索 AI 工具',
    clearSearch: '清除搜索',
    visit: '访问官网',
    emptyResult: '没有找到匹配的工具，换个关键词试试。',
    notFound: '未找到该工具',
    backHome: '返回首页',
    related: '同类推荐',
    ratingMid: ' / 5 · ',
    reviewsSuffix: ' 条评价',
    footerTagline: '全球 AI Agent 产品导航',
    footerDomainTpl: '主域名 {domain}（权威来源）',
    sidebarAria: '分类侧栏',
    catNavAria: '工具分类',
    openMenu: '打开分类菜单',
    homeAria: '{name} 首页',
    catCountTpl: '共收录 {count} 款工具，点击直达官网。',
    pricing: { Free: '免费', Freemium: '免费增值', Paid: '付费', Trial: '免费试用' }
  },
  en: {
    all: 'All',
    allTools: 'All tools',
    heroTitle: 'Discover the best AI tools',
    heroSubTpl: 'Browse {count} live, real-world AI agents and tools by use case.',
    countUnitPre: '',
    countUnitPost: ' tools',
    searchPlaceholder: 'Search tools, descriptions or tags…',
    searchAria: 'Search AI tools',
    clearSearch: 'Clear search',
    visit: 'Visit site',
    emptyResult: 'No tools match your search. Try another keyword.',
    notFound: 'Tool not found',
    backHome: 'Back to home',
    related: 'Related tools',
    ratingMid: ' / 5 · ',
    reviewsSuffix: ' reviews',
    footerTagline: 'Global AI agent directory',
    footerDomainTpl: 'Primary domain {domain} (authoritative source)',
    sidebarAria: 'Category sidebar',
    catNavAria: 'Tool categories',
    openMenu: 'Open category menu',
    homeAria: '{name} home',
    catCountTpl: '{count} tools listed — click through to each official site.',
    pricing: { Free: 'Free', Freemium: 'Freemium', Paid: 'Paid', Trial: 'Free trial' }
  }
};

// Look up a UI string. Falls back to the default locale, then to the key.
export function t(locale, key) {
  const L = STRINGS[locale] || STRINGS[DEFAULT_LOCALE];
  if (key in L) return L[key];
  const D = STRINGS[DEFAULT_LOCALE];
  return key in D ? D[key] : key;
}

// Localized pricing label.
export function pricingLabel(locale, pricing) {
  const L = STRINGS[locale] || STRINGS[DEFAULT_LOCALE];
  return (L.pricing && L.pricing[pricing]) || pricing;
}

// Resolve a localized data field. Accepts:
//   - a plain string (returned as-is, e.g. tool.name for most tools)
//   - a { zh, en } object of strings
//   - a { zh, en } object of arrays (tags)
// Falls back to the Chinese value, then to an empty string / array.
export function pick(value, locale) {
  if (value == null) return '';
  if (typeof value === 'string' || Array.isArray(value)) return value;
  if (typeof value === 'object') {
    if (value[locale] != null) return value[locale];
    if (value[DEFAULT_LOCALE] != null) return value[DEFAULT_LOCALE];
  }
  return value;
}

// Interpolate {token} placeholders.
export function fmt(tpl, vars) {
  return String(tpl).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

// Map an application path to its localized URL.
//   zh -> path unchanged            ("/", "/category/coding", "/tool/cursor")
//   en -> prefixed with "/en"       ("/en/", "/en/category/coding", ...)
export function localizedPath(locale, path = '/') {
  const p = path.startsWith('/') ? path : '/' + path;
  if (locale === 'en') return p === '/' ? '/en/' : '/en' + p;
  return p;
}

// Strip a leading "/en" prefix, returning the locale-neutral application path.
export function stripLocale(path = '/') {
  if (path === '/en' || path === '/en/') return '/';
  if (path.startsWith('/en/')) return path.slice(3);
  return path;
}

// Detect the locale a first-time visitor most likely wants from their browser.
export function detectLocale() {
  if (typeof navigator === 'undefined') return DEFAULT_LOCALE;
  const langs = navigator.languages && navigator.languages.length
    ? navigator.languages
    : [navigator.language || ''];
  for (const l of langs) {
    const low = String(l).toLowerCase();
    if (low.startsWith('zh')) return 'zh';
    if (low.startsWith('en')) return 'en';
  }
  return DEFAULT_LOCALE;
}

// Locale-aware review-count formatting.
//   zh: 12000 -> "1.2万"      en: 12000 -> "12k"
export function fmtReviews(locale, n) {
  if (locale === 'en') {
    if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    return String(n);
  }
  if (n >= 10000) return (n / 10000).toFixed(1).replace(/\.0$/, '') + '万';
  return String(n);
}
