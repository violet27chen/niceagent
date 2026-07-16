import React, { useRef, useState, useMemo, useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { CategoryNav } from './components/CategoryNav';
import { ToolCard } from './components/ToolCard';
import { SearchBox } from './components/SearchBox';
import { BrandIcon } from './components/BrandIcon';
import { MenuIcon, ArrowRightIcon } from './uiIcons';
import { BRAND_ICONS } from './iconRegistry';
import { DOMAIN } from './seo';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(useGSAP, ScrollTrigger);
}

const ACCENT = '#6C5CE7';
const SHADOW_REST = '0 1px 3px rgba(16,16,31,0.06)';
const SHADOW_HOVER = '0 14px 34px rgba(16,16,31,0.15)';
const BORDER_REST = '#E5E5EA';

// Placeholder -> replace with the project's source repository.
const GITHUB_URL = 'https://github.com';

const PRICING_LABEL = {
  Free: '免费', Freemium: '免费增值', Paid: '付费', Trial: '免费试用'
};

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function updateMeta(activeCat, categories, site, count) {
  let title;
  let desc;
  if (activeCat === 'all') {
    title = `${site.name} - ${site.tagline}`;
    desc = site.description;
  } else {
    const cat = categories.find((c) => c.id === activeCat);
    title = `${cat ? cat.name : site.name} - ${site.name}`;
    desc = cat ? `${cat.description} 共收录 ${count} 款工具，点击直达官网。` : site.description;
  }
  document.title = title;
  const meta = document.querySelector('meta[name="description"]');
  if (meta) meta.setAttribute('content', desc);
}

function DirectoryApp({ initial, query }) {
  const { site, categories, tools } = initial.data;
  const [activeCat, setActiveCat] = useState(
    initial.view.type === 'category' ? initial.view.id : 'all'
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef(null);
  const gridRef = useRef(null);

  const counts = useMemo(() => {
    const m = {};
    for (const t of tools) m[t.category] = (m[t.category] || 0) + 1;
    return m;
  }, [tools]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tools.filter((t) => {
      if (activeCat !== 'all' && t.category !== activeCat) return false;
      if (!q) return true;
      const hay = (t.name + ' ' + t.description + ' ' + t.tags.join(' ')).toLowerCase();
      return hay.includes(q);
    });
  }, [tools, activeCat, query]);

  const activeCategory = activeCat === 'all' ? null : categories.find((c) => c.id === activeCat);

  useEffect(() => {
    const url = activeCat === 'all' ? '/' : `/category/${activeCat}`;
    window.history.pushState({ cat: activeCat }, '', url);
    updateMeta(activeCat, categories, site, filtered.length);
  }, [activeCat]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSelect = (id) => {
    setActiveCat(id);
    setMenuOpen(false);
  };

  useGSAP(
    () => {
      const cards = gsap.utils.toArray('.card', gridRef.current);
      if (!cards.length) return;
      const reduce = prefersReducedMotion();

      if (reduce) {
        gsap.set(cards, { opacity: 1, y: 0 });
        return;
      }

      gsap.set(cards, { opacity: 0, y: 18 });
      const batches = ScrollTrigger.batch(cards, {
        start: 'top 94%',
        onEnter: (els) =>
          gsap.to(els, {
            opacity: 1,
            y: 0,
            duration: 0.5,
            ease: 'power2.out',
            stagger: 0.05,
            overwrite: true
          })
      });
      ScrollTrigger.refresh();

      const enter = (card) => () =>
        gsap.to(card, {
          y: -6,
          boxShadow: SHADOW_HOVER,
          borderColor: ACCENT,
          duration: 0.35,
          ease: 'back.out(2)'
        });
      const leave = (card) => () =>
        gsap.to(card, {
          y: 0,
          boxShadow: SHADOW_REST,
          borderColor: BORDER_REST,
          duration: 0.35,
          ease: 'power2.out'
        });
      const handlers = cards.map((card) => {
        const onEnter = enter(card);
        const onLeave = leave(card);
        card.addEventListener('mouseenter', onEnter);
        card.addEventListener('mouseleave', onLeave);
        return [card, onEnter, onLeave];
      });

      return () => {
        batches.forEach((b) => b.kill());
        handlers.forEach(([card, onEnter, onLeave]) => {
          card.removeEventListener('mouseenter', onEnter);
          card.removeEventListener('mouseleave', onLeave);
        });
      };
    },
    { scope: containerRef, dependencies: [activeCat, query] }
  );

  return (
    <div className="shell" ref={containerRef}>
      <aside className={`sidebar${menuOpen ? ' is-open' : ''}`} aria-label="分类侧栏">
        <CategoryNav
          categories={categories}
          active={activeCat}
          counts={counts}
          total={tools.length}
          onSelect={handleSelect}
        />
      </aside>

      {menuOpen && <div className="sidebar__scrim" onClick={() => setMenuOpen(false)} />}

      <main className="main">
        <header className="hero">
          <button
            type="button"
            className="hero__menu"
            onClick={() => setMenuOpen(true)}
            aria-label="打开分类菜单"
          >
            <MenuIcon width={20} height={20} />
          </button>
          <div className="hero__text">
            <h1 className="hero__title">
              {activeCategory ? activeCategory.name : '发现最好的 AI 工具'}
            </h1>
            <p className="hero__sub">
              {activeCategory
                ? activeCategory.description
                : `按场景浏览全球 AI Agent 与智能工具，共 ${tools.length} 款真实在运营的产品。`}
            </p>
          </div>
          <div className="hero__count">
            共 <strong>{filtered.length}</strong> 款
          </div>
        </header>

        <div className="grid" ref={gridRef}>
          {filtered.map((t) => (
            <ToolCard key={t.id} tool={t} />
          ))}
        </div>

        {filtered.length === 0 && (
          <p className="empty">没有找到匹配的工具，换个关键词试试。</p>
        )}
      </main>
    </div>
  );
}

function ToolDetailApp({ initial }) {
  const { site, categories, tools } = initial.data;
  const tool = tools.find((t) => t.id === initial.view.id) || null;
  const containerRef = useRef(null);
  const gridRef = useRef(null);

  const category = tool ? categories.find((c) => c.id === tool.category) : null;
  const related = tool
    ? tools.filter((t) => t.category === tool.category && t.id !== tool.id).slice(0, 4)
    : [];

  useGSAP(
    () => {
      const reduce = prefersReducedMotion();
      const cards = gsap.utils.toArray('.card', gridRef.current);
      if (reduce) {
        gsap.set(cards, { opacity: 1, y: 0 });
        return;
      }
      gsap.from('.detail', { opacity: 0, y: 16, duration: 0.5, ease: 'power2.out' });
      if (cards.length) {
        gsap.fromTo(
          cards,
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out', stagger: 0.06, delay: 0.1 }
        );
      }
    },
    { scope: containerRef }
  );

  if (!tool) {
    return (
      <div className="shell" ref={containerRef}>
        <main className="main">
          <div className="detail detail--missing">
            <h1>未找到该工具</h1>
            <a className="backlink" href="/">← 返回首页</a>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="shell" ref={containerRef}>
      <main className="main">
        <a className="backlink" href={category ? `/category/${category.id}` : '/'}>
          ← {category ? category.name : '全部工具'}
        </a>

        <section className="detail">
          <div className="detail__icon">
            <BrandIcon name={tool.icon} emoji={tool.emoji} size={72} />
          </div>
          <div className="detail__head">
            <h1 className="detail__name">{tool.name}</h1>
            <div className="detail__rating">
              <span className="card__rating">
                <span className="card__rating-val">{tool.rating.toFixed(1)}</span>
                <span className="card__reviews">/ 5 · {tool.reviews.toLocaleString()} 条评价</span>
              </span>
              <span className={`badge badge--${tool.pricing.toLowerCase()}`}>
                {PRICING_LABEL[tool.pricing] || tool.pricing}
              </span>
            </div>
          </div>
          <p className="detail__desc">{tool.description}</p>
          <div className="detail__tags">
            {tool.tags.map((t) => (
              <span className="tag" key={t}>{t}</span>
            ))}
          </div>
          <a className="detail__visit" href={tool.url} target="_blank" rel="noopener noreferrer">
            访问官网 <ArrowRightIcon width={16} height={16} />
          </a>
        </section>

        {related.length > 0 && (
          <>
            <h2 className="related__title">同类推荐</h2>
            <div className="grid" ref={gridRef}>
              {related.map((t) => (
                <ToolCard key={t.id} tool={t} />
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default function App({ initial }) {
  const isTool = initial.view && initial.view.type === 'tool';
  const [query, setQuery] = useState('');

  return (
    <div className="app">
      <header className="navbar">
        <a className="brand" href="/" aria-label={`${initial.data.site.name} 首页`}>
          <span className="brand__mark" aria-hidden="true">N</span>
          <span className="brand__name">{initial.data.site.name}</span>
          <span className="brand__domain">{DOMAIN.replace('https://', '')}</span>
        </a>

        <div className="navbar__search">
          {!isTool && <SearchBox onChange={setQuery} />}
        </div>

        <nav className="navbar__links" aria-label="外部链接">
          <a
            className="navbar__github"
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
          >
            {BRAND_ICONS.Github ? <BRAND_ICONS.Github size={20} /> : null}
          </a>
        </nav>
      </header>

      {isTool ? (
        <ToolDetailApp initial={initial} />
      ) : (
        <DirectoryApp initial={initial} query={query} />
      )}

      <footer className="footer">
        <span>{initial.data.site.name} · 全球 AI Agent 产品导航</span>
        <span className="footer__domain">主域名 {DOMAIN.replace('https://', '')}（权威来源）</span>
      </footer>
    </div>
  );
}
