import React from 'react';
import { BRAND_ICONS } from '../iconRegistry';

// Renders a brand logo from @lobehub/icons when the curated registry has it.
// If the tool has no logo (icon === "" or an unknown name) it renders NOTHING —
// no emoji, no monogram, no placeholder (per the project's icon policy).
export function BrandIcon({ name, size = 40, className, style }) {
  const C = name ? BRAND_ICONS[name] : null;
  if (!C) return null;
  return <C size={size} className={className} style={style} />;
}
