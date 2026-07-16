import React from 'react';

export function CategoryNav({ categories, active, counts, total, onSelect }) {
  return (
    <nav className="catnav" aria-label="工具分类">
      <button
        type="button"
        className={`catnav__item${active === 'all' ? ' is-active' : ''}`}
        data-cat="all"
        onClick={() => onSelect('all')}
      >
        <span className="catnav__emoji" aria-hidden="true">🧭</span>
        <span className="catnav__name">全部</span>
        <span className="catnav__count">{total}</span>
      </button>

      {categories.map((c) => (
        <button
          type="button"
          key={c.id}
          className={`catnav__item${active === c.id ? ' is-active' : ''}`}
          data-cat={c.id}
          onClick={() => onSelect(c.id)}
        >
          <span className="catnav__emoji" aria-hidden="true">{c.emoji}</span>
          <span className="catnav__name">{c.name}</span>
          <span className="catnav__count">{counts[c.id] || 0}</span>
        </button>
      ))}
    </nav>
  );
}
