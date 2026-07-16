import React from 'react';
import { CATEGORY_ICONS, CompassIcon } from '../uiIcons';
import { pick, t } from '../i18n';

export function CategoryNav({ categories, active, counts, total, onSelect, locale }) {
  return (
    <nav className="catnav" aria-label={t(locale, 'catNavAria')}>
      <button
        type="button"
        className={`catnav__item${active === 'all' ? ' is-active' : ''}`}
        data-cat="all"
        onClick={() => onSelect('all')}
      >
        <span className="catnav__ico" aria-hidden="true"><CompassIcon width={18} height={18} /></span>
        <span className="catnav__name">{t(locale, 'all')}</span>
        <span className="catnav__count">{total}</span>
      </button>

      {categories.map((c) => {
        const Ico = CATEGORY_ICONS[c.icon] || null;
        return (
          <button
            type="button"
            key={c.id}
            className={`catnav__item${active === c.id ? ' is-active' : ''}`}
            data-cat={c.id}
            onClick={() => onSelect(c.id)}
          >
            <span className="catnav__ico" aria-hidden="true">
              {Ico ? <Ico width={18} height={18} /> : null}
            </span>
            <span className="catnav__name">{pick(c.name, locale)}</span>
            <span className="catnav__count">{counts[c.id] || 0}</span>
          </button>
        );
      })}
    </nav>
  );
}
