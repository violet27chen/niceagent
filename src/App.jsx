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
import {
  DEFAULT_LOCALE, pick, t, pricingLabel, fmt, localizedPath, stripLocale
} from './i18n';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(useGSAP, ScrollTrigger);
}

const ACCENT = '#6C5CE7';
const SHADOW_REST = '0 1px 3px rgba(16,16,31,0.06)';
const SHADOW_HOVER = '0 14px 34px rgba(16,16,31,0.15)';
const BORDER_REST = '#E5E5EA';

// Placeholder -> replace with the project's source repository.
const GITHUB_URL = 'https://github.com/violet27chen/niceagent';

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function updateMeta(locale, activeCat, categories, site, count) {
  const siteName = pick(site.name, locale);
  let title;
  let desc;
  if (activeCat === 'all') {
    title = `${siteName} - ${pick(site.tagline, locale)}`;
    desc = pick(site.description, locale);
  } else {
    const cat = categories.find((c) => c.id === activeCat);
    const catName = cat ? pick(cat.name, locale) : siteName;
    title = `${catName} - ${siteName}`;
    desc = cat
      ? `${pick(cat.description, locale)} ${fmt(t(locale, 'catCountTpl'), { count })}`
      : pick(site.description, locale);
  }
  document.title = title;
  const meta = document.querySelector('meta[name="description"]');
  if (meta) meta.setAttribute('content', desc);
}

function DirectoryApp({ initial, query, locale }) {
  const { site, categories, tools } = initial.data;
  const [activeCat, setActiveCat] = useState(
    initial.view.type === 'category' ? initial.view.id : 'all'
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef(null);
  const gridRef = useRef(null);

  const counts = useMemo(() => {
    const m = {};
    for (const tool of tools) m[tool.category] = (m[tool.category] || 0) + 1;
    return m;
  }, [tools]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tools.filter((tool) => {
      if (activeCat !== 'all' && tool.category !== activeCat) return false;
      if (!q) return true;
      const name = pick(tool.name, locale);
      const desc = pick(tool.description, locale);
      const tags = (pick(tool.tags, locale) || []).join(' ');
      return (`${name} ${desc} ${tags}`).toLowerCase().includes(q);
    });
  }, [tools, activeCat, query, locale]);

  const activeCategory = activeCat === 'all' ? null : categories.find((c) => c.id === activeCat);

  useEffect(() => {
    const url = activeCat === 'all'
      ? localizedPath(locale, '/')
      : localizedPath(locale, `/category/${activeCat}`);
    window.history.pushState({ cat: activeCat }, '', url);
    updateMeta(locale, activeCat, categories, site, filtered.length);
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
      <aside className={`sidebar${menuOpen ? ' is-open' : ''}`} aria-label={t(locale, 'sidebarAria')}>
        <CategoryNav
          categories={categories}
          active={activeCat}
          counts={counts}
          total={tools.length}
          onSelect={handleSelect}
          locale={locale}
        />
      </aside>

      {menuOpen && <div className="sidebar__scrim" onClick={() => setMenuOpen(false)} />}

      <main className="main">
        <header className="hero">
          <button
            type="button"
            className="hero__menu"
            onClick={() => setMenuOpen(true)}
            aria-label={t(locale, 'openMenu')}
          >
            <MenuIcon width={20} height={20} />
          </button>
          <div className="hero__text">
            <h1 className="hero__title">
              {activeCategory ? pick(activeCategory.name, locale) : t(locale, 'heroTitle')}
            </h1>
            <p className="hero__sub">
              {activeCategory
                ? pick(activeCategory.description, locale)
                : fmt(t(locale, 'heroSubTpl'), { count: tools.length })}
            </p>
          </div>
          <div className="hero__count">
            {t(locale, 'countUnitPre')}<strong>{filtered.length}</strong>{t(locale, 'countUnitPost')}
          </div>
        </header>

        <div className="grid" ref={gridRef}>
          {filtered.map((tool) => (
            <ToolCard key={tool.id} tool={tool} locale={locale} />
          ))}
        </div>

        {filtered.length === 0 && (
          <p className="empty">{t(locale, 'emptyResult')}</p>
        )}
      </main>
    </div>
  );
}

function ToolDetailApp({ initial, locale }) {
  const { categories, tools } = initial.data;
  const tool = tools.find((tl) => tl.id === initial.view.id) || null;
  const containerRef = useRef(null);
  const gridRef = useRef(null);

  const category = tool ? categories.find((c) => c.id === tool.category) : null;
  const related = tool
    ? tools.filter((tl) => tl.category === tool.category && tl.id !== tool.id).slice(0, 4)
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
            <h1>{t(locale, 'notFound')}</h1>
            <a className="backlink" href={localizedPath(locale, '/')}>← {t(locale, 'backHome')}</a>
          </div>
        </main>
      </div>
    );
  }

  const name = pick(tool.name, locale);
  const desc = pick(tool.description, locale);
  const tags = pick(tool.tags, locale) || [];
  const hasIcon = Boolean(tool.icon);

  return (
    <div className="shell" ref={containerRef}>
      <main className="main">
        <a
          className="backlink"
          href={category ? localizedPath(locale, `/category/${category.id}`) : localizedPath(locale, '/')}
        >
          ← {category ? pick(category.name, locale) : t(locale, 'allTools')}
        </a>

        <section className="detail">
          {hasIcon && (
            <div className="detail__icon">
              <BrandIcon name={tool.icon} size={72} />
            </div>
          )}
          <div className="detail__head">
            <h1 className="detail__name">{name}</h1>
            <div className="detail__rating">
              <span className="card__rating">
                <span className="card__rating-val">{tool.rating.toFixed(1)}</span>
                <span className="card__reviews">
                  {t(locale, 'ratingMid')}{tool.reviews.toLocaleString(locale === 'en' ? 'en-US' : 'zh-CN')}{t(locale, 'reviewsSuffix')}
                </span>
              </span>
              <span className={`badge badge--${tool.pricing.toLowerCase()}`}>
                {pricingLabel(locale, tool.pricing)}
              </span>
            </div>
          </div>
          <p className="detail__desc">{desc}</p>
          <div className="detail__tags">
            {tags.map((tg) => (
              <span className="tag" key={tg}>{tg}</span>
            ))}
          </div>
          <a className="detail__visit" href={tool.url} target="_blank" rel="noopener noreferrer">
            {t(locale, 'visit')} <ArrowRightIcon width={16} height={16} />
          </a>
        </section>

        {related.length > 0 && (
          <>
            <h2 className="related__title">{t(locale, 'related')}</h2>
            <div className="grid" ref={gridRef}>
              {related.map((rt) => (
                <ToolCard key={rt.id} tool={rt} locale={locale} />
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function currentAppPath(view) {
  if (view && view.type === 'category') return `/category/${view.id}`;
  if (view && view.type === 'tool') return `/tool/${view.id}`;
  return '/';
}

function LangSwitch({ locale, view }) {
  const other = locale === 'zh' ? 'en' : 'zh';
  const ssrHref = localizedPath(other, currentAppPath(view));

  const go = (target) => (e) => {
    if (typeof window === 'undefined') return;
    e.preventDefault();
    const appPath = stripLocale(window.location.pathname);
    window.location.href = localizedPath(target, appPath);
  };

  return (
    <div className="langswitch" role="group" aria-label="Language">
      <a
        className={`langswitch__opt${locale === 'zh' ? ' is-active' : ''}`}
        href={locale === 'zh' ? undefined : localizedPath('zh', currentAppPath(view))}
        onClick={locale === 'zh' ? undefined : go('zh')}
        aria-current={locale === 'zh' ? 'true' : undefined}
      >中</a>
      <span className="langswitch__sep" aria-hidden="true">/</span>
      <a
        className={`langswitch__opt${locale === 'en' ? ' is-active' : ''}`}
        href={locale === 'en' ? undefined : ssrHref}
        onClick={locale === 'en' ? undefined : go('en')}
        aria-current={locale === 'en' ? 'true' : undefined}
      >EN</a>
    </div>
  );
}

export default function App({ initial }) {
  const locale = (initial && initial.locale) || DEFAULT_LOCALE;
  const isTool = initial.view && initial.view.type === 'tool';
  const [query, setQuery] = useState('');
  const siteName = pick(initial.data.site.name, locale);

  return (
    <div className="app">
      <header className="navbar">
        <a className="brand" href={localizedPath(locale, '/')} aria-label={fmt(t(locale, 'homeAria'), { name: siteName })}>
          <img src="/icon.png" alt="" className="brand__icon" aria-hidden="true" />
          <span className="brand__name">{siteName}</span>
          <span className="brand__domain">{DOMAIN.replace('https://', '')}</span>
        </a>

        <div className="navbar__search">
          {!isTool && <SearchBox onChange={setQuery} locale={locale} />}
        </div>

        <nav className="navbar__links" aria-label="Site links">
          <LangSwitch locale={locale} view={initial.view} />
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
        <ToolDetailApp initial={initial} locale={locale} />
      ) : (
        <DirectoryApp initial={initial} query={query} locale={locale} />
      )}

      <footer className="footer">
        <span>{siteName} · {t(locale, 'footerTagline')}</span>
        <span className="footer__domain">{fmt(t(locale, 'footerDomainTpl'), { domain: DOMAIN.replace('https://', '') })}</span>
      </footer>
    </div>
  );
}
