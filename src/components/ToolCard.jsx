import React from 'react';
import { BrandIcon } from './BrandIcon';
import { ArrowRightIcon, StarIcon, ExternalLinkIcon } from '../uiIcons';
import { pick, t, pricingLabel, fmtReviews, localizedPath } from '../i18n';

export function ToolCard({ tool, locale }) {
  const name = pick(tool.name, locale);
  const desc = pick(tool.description, locale);
  const tags = pick(tool.tags, locale) || [];
  const hasIcon = Boolean(tool.icon);

  const openOfficial = (e) => {
    // Card background click -> official site (primary action per spec).
    if (e.target.closest('a')) return; // let inner links handle themselves
    window.open(tool.url, '_blank', 'noopener,noreferrer');
  };

  return (
    <article className="card" data-id={tool.id} data-cat={tool.category} onClick={openOfficial}>
      <div className="card__top">
        {hasIcon && (
          <div className="card__icon">
            <BrandIcon name={tool.icon} size={44} imageUrl={tool.imageUrl} />
          </div>
        )}
        <div className="card__head">
          <a
            className="card__name"
            href={localizedPath(locale, `/tool/${tool.id}`)}
            onClick={(e) => e.stopPropagation()}
          >
            {name}
          </a>
          <div className="card__rating" title={`${tool.rating} / 5 · ${tool.reviews}`}>
            <StarIcon width={13} height={13} />
            <span className="card__rating-val">{tool.rating.toFixed(1)}</span>
            <span className="card__reviews">({fmtReviews(locale, tool.reviews)})</span>
          </div>
        </div>
      </div>

      <p className="card__desc">{desc}</p>

      <div className="card__tags">
        {tags.map((tg) => (
          <span className="tag" key={tg}>{tg}</span>
        ))}
      </div>

      <div className="card__foot">
        <span className={`badge badge--${tool.pricing.toLowerCase()}`}>
          {pricingLabel(locale, tool.pricing)}
        </span>
        <a
          className="card__visit"
          href={tool.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
        >
          {t(locale, 'visit')}
          <ExternalLinkIcon width={14} height={14} />
        </a>
      </div>
    </article>
  );
}
