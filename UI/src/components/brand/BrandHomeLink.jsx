import React from 'react';
import BrandLogo from './BrandLogo.jsx';
import { homeLink } from '../../sitePaths.js';

export default function BrandHomeLink({ page, t, placement }) {
  return (
    <a className="brand-link" href={homeLink(page, 'home')} aria-label={t.labels.brandHome}>
      <BrandLogo placement={placement} decorative />
    </a>
  );
}
