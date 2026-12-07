import React from 'react';
import BrandHomeLink from '../brand/BrandHomeLink.jsx';
import Navigation from './Navigation.jsx';
import { policyLink } from '../../sitePaths.js';

export default function Footer({ t, page }) {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <BrandHomeLink page={page} t={t} placement="footer" />
          <p>{t.footer.description}</p>
        </div>
        <div>
          <h2 className="eyebrow">{t.footer.explore}</h2>
          <nav aria-label={t.labels.footerNav}><Navigation t={t} page={page} /></nav>
        </div>
        <div>
          <h2 className="eyebrow">{t.footer.contact}</h2>
          <p>{t.appointment.pending}</p>
        </div>
        <div>
          <h2 className="eyebrow">{t.footer.legal}</h2>
          <nav aria-label={t.labels.policyNav}>
            {['privacy', 'terms'].map((id) => (
              <a key={id} href={policyLink(id)} aria-current={page === id ? 'page' : undefined}>{t.policies[id].title}</a>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
