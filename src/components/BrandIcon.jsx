import React from 'react';
import { BRAND_ICONS } from '../iconRegistry';

// Renders a brand logo from @lobehub/icons when the curated registry has it.
// If the tool has no logo (icon === "" or an unknown name) it renders NOTHING —
// no emoji, no monogram, no placeholder (per the project's icon policy).
export function BrandIcon({ name, size = 40, className, style, imageUrl }) {
  // Use image URL if provided (for colored logos)
  if (imageUrl) {
    return (
      <img 
        src={imageUrl} 
        alt={name}
        width={size}
        height={size}
        className={className}
        style={{ ...style, objectFit: 'contain' }}
      />
    );
  }
  
  // Use CDN image for colored logo
  const cdnUrl = `https://unpkg.com/@lobehub/icons-static-svg@latest/icons/${name.toLowerCase()}.svg`;
  
  return (
    <img 
      src={cdnUrl} 
      alt={name}
      width={size}
      height={size}
      className={className}
      style={{ ...style, objectFit: 'contain' }}
    />
  );
}
