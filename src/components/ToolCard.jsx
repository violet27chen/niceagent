import React from 'react';
import { BrandIcon } from './BrandIcon';
import { ArrowRightIcon, StarIcon, ExternalLinkIcon } from '../uiIcons';

const PRICING_LABEL = {
  Free: '免费',
  Freemium: '免费增值',
  Paid: '付费',
  Trial: '免费试用'
};

function fmtReviews(n) {
  if (n >= 10000) return (n / 10000).toFixed(1).replace(/\.0$/, '') + '万';
  return String(n);
}

export function ToolCard({ tool }) {
  const openOfficial = (e) => {
    // Card background click -> official site (primary action per spec).
    if (e.target.closest('a')) return; // let inner links handle themselves
    window.open(tool.url, '_blank', 'noopener,noreferrer');
  };

  return (
    <article className="card" data-id={tool.id} data-cat={tool.category} onClick={openOfficial}>
      <div className="card__top">
        <div className="card__icon">
          <BrandIcon name={tool.icon} emoji={tool.emoji} size={44} />
        </div>
        <div className="card__head">
          <a className="card__name" href={`/tool/${tool.id}`} onClick={(e) => e.stopPropagation()}>
            {tool.name}
          </a>
          <div className="card__rating" title={`${tool.rating} / 5 · ${tool.reviews} 条评价`}>
            <StarIcon width={13} height={13} />
            <span className="card__rating-val">{tool.rating.toFixed(1)}</span>
            <span className="card__reviews">({fmtReviews(tool.reviews)})</span>
          </div>
        </div>
      </div>

      <p className="card__desc">{tool.description}</p>

      <div className="card__tags">
        {tool.tags.map((t) => (
          <span className="tag" key={t}>{t}</span>
        ))}
      </div>

      <div className="card__foot">
        <span className={`badge badge--${tool.pricing.toLowerCase()}`}>
          {PRICING_LABEL[tool.pricing] || tool.pricing}
        </span>
        <a
          className="card__visit"
          href={tool.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
        >
          访问官网
          <ExternalLinkIcon width={14} height={14} />
        </a>
      </div>
    </article>
  );
}
