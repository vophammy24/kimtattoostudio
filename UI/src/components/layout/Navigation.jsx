import React from 'react';
import { navItems } from '../../i18n/content.js';
import { bookingLink, homeLink, stylesLink } from '../../sitePaths.js';

export default function Navigation({ t, page, onSelect }) {
  return navItems.map((id) => id === 'appointment' ? (
    <a key={id} className="nav-booking" href={bookingLink} aria-current={page === 'booking' ? 'page' : undefined} onClick={onSelect}>{t.nav[id]}</a>
  ) : (
    <a key={id} href={id === 'styles' ? stylesLink() : homeLink(page, id)}
      aria-current={id === 'styles' && page === 'styles' ? 'page' : undefined} onClick={onSelect}>{t.nav[id]}</a>
  ));
}
