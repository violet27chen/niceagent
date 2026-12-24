import React from 'react';

// Self-hosted brand logos from public/icons/<name>.svg (pinned to
// @lobehub/icons-static-svg 1.107.0; Ideogram uses its official symbol).
// No external CDN requests at runtime; an optional imageUrl overrides the path.
export function BrandIcon({ name, size = 40, className, style, imageUrl }) {
  const src = imageUrl || `/icons/${String(name).toLowerCase()}.svg`;
  return (
    <img
      src={src}
      alt={name}
      width={size}
      height={size}
      className={className}
      style={{ ...style, objectFit: 'contain' }}
      loading="lazy"
    />
  );
}
