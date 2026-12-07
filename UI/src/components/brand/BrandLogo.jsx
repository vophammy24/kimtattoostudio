import React from 'react';

export default function BrandLogo({ placement, decorative = false }) {
  return (
    <span
      className={`kim-brand-logo kim-brand-logo--${placement}`}
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : 'KIM TATTOO STUDIO'}
    />
  );
}
