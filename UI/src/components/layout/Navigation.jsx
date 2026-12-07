import React from 'react';
import { navItems } from '../../i18n/content.js';
import { homeLink } from '../../sitePaths.js';

export default function Navigation({ t, page, onSelect }) {
  return navItems.map((id) => <a key={id} href={homeLink(page, id)} onClick={onSelect}>{t.nav[id]}</a>);
}
