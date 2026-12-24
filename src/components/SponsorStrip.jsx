import React from 'react';
import { BrandIcon } from './BrandIcon';
import { ArrowRightIcon } from '../uiIcons';
import { pick, t } from '../i18n';

// Configurable, build-time-rendered featured / sponsored placements.
// Every link carries rel="sponsored nofollow ..." and a visible disclosure
// badge; placements never alter a tool's official URL or JSON-LD data.
export function SponsorStrip({ sponsors, locale, compact = false }) {
  if (!Array.isArray(sponsors) || sponsors.length === 0) return null;

  return (
    <section
      className={`sponsors${compact ? ' sponsors--compact' : ''}`}
      aria-label={t(locale, 'sponsoredAria')}
    >
      <div className="sponsors__head">
        <span className="sponsors__title">{t(locale, 'featuredTitle')}</span>
        <span className="sponsors__note">{t(locale, 'sponsoredNote')}</span>
      </div>
      <div className="sponsors__grid">
        {sponsors.map((s) => (
          <a
            className="sponsor-card"
            key={s.id}
            href={s.url}
            target="_blank"
            rel={s.rel}
          >
            <div className="sponsor-card__top">
              <div className="sponsor-card__icon">
                <BrandIcon name={s.icon} size={36} />
              </div>
              <div className="sponsor-card__head">
                <span className="sponsor-card__name">{pick(s.name, locale)}</span>
                <span className="sponsor-card__label">{pick(s.label, locale)}</span>
              </div>
              <ArrowRightIcon width={15} height={15} className="sponsor-card__arrow" />
            </div>
            <p className="sponsor-card__desc">{pick(s.description, locale)}</p>
          </a>
        ))}
      </div>
    </section>
  );
}
