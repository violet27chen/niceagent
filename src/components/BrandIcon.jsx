import React from 'react';
import { BRAND_ICONS } from '../iconRegistry';

// Renders a tool / brand icon. Uses @lobehub/icons when the brand exists in the
// curated registry, otherwise falls back to the tool's emoji (per spec 2.4).
export function BrandIcon({ name, emoji, size = 40, className, style }) {
  const C = name ? BRAND_ICONS[name] : null;
  if (C) {
    return <C size={size} className={className} style={style} />;
  }
  return (
    <span
      className={className}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.82),        // NOSONAR -- intentional emoji sizing
        lineHeight: 1,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        ...style
      }}
      aria-hidden="true"
    >
      {emoji || '🔧'}
    </span>
  );
}
