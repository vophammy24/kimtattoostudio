import React from 'react';
import { base } from '../../sitePaths.js';

export default function BrandLogo({ placement, decorative = false }) {
  return (
    <img
      className={`kim-brand-logo kim-brand-logo--${placement}`}
      src={`${base}images/logo.png`}
      width={428}
      height={428}
      alt={decorative ? '' : 'KIM TATTOO STUDIO'}
    />
  );
}
