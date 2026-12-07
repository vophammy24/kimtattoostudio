import React, { useEffect, useRef, useState } from 'react';
import BrandHomeLink from '../brand/BrandHomeLink.jsx';
import Navigation from './Navigation.jsx';

function PreferenceToggle({ label, onClick, children }) {
  return (
    <button className="kim-navbar-toggle" type="button" aria-label={label} title={label} onClick={onClick}>
      <span className="kim-navbar-toggle__label" aria-hidden="true">{children}</span>
    </button>
  );
}

export default function Navbar({ t, page, preferences }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const header = useRef(null);
  const menu = useRef(null);
  const trigger = useRef(null);
  const { language, theme, select } = preferences;
  const languageCode = language.toUpperCase();
  const nextLanguage = language === 'vi' ? 'en' : 'vi';
  const nextTheme = theme === 'light' ? 'dark' : 'light';

  useEffect(() => {
    const root = document.documentElement;
    const element = header.current;
    const observer = new ResizeObserver(() => {
      root.style.setProperty('--header-height', `${element.getBoundingClientRect().height}px`);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      root.style.removeProperty('--header-height');
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const inlineNav = window.matchMedia('(min-width: 768px)');
    menu.current.querySelector('a')?.focus();
    function onKey(event) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        trigger.current.focus();
      }
    }
    function onResize(event) {
      if (event.matches) setMenuOpen(false);
    }
    document.addEventListener('keydown', onKey);
    inlineNav.addEventListener('change', onResize);
    return () => {
      document.removeEventListener('keydown', onKey);
      inlineNav.removeEventListener('change', onResize);
    };
  }, [menuOpen]);

  return (
    <header className="header" ref={header}>
      <a className="skip" href="#main">{t.labels.skip}</a>
      <div className="container header-inner">
        <button ref={trigger} type="button" className="menu-trigger" aria-controls="primary-nav" aria-expanded={menuOpen}
          aria-label={menuOpen ? t.labels.closeMenu : t.labels.open} onClick={() => setMenuOpen(!menuOpen)}>
          <span aria-hidden="true">{menuOpen ? '×' : '☰'}</span>
        </button>
        <BrandHomeLink page={page} t={t} placement="navbar" />
        <nav ref={menu} id="primary-nav" className="primary-nav" data-open={menuOpen} aria-label={t.labels.primaryNav}>
          <Navigation t={t} page={page} onSelect={() => setMenuOpen(false)} />
        </nav>
        <div className="header-controls">
          <PreferenceToggle label={`${languageCode} — ${t.labels.switchLanguage}`} onClick={() => select('language', nextLanguage)}>
            {languageCode}
          </PreferenceToggle>
          <PreferenceToggle label={`${t.labels[theme]} — ${t.labels.switchTheme[nextTheme]}`} onClick={() => select('theme', nextTheme)}>
            <span className="theme-icon">{theme === 'light' ? '☼' : '☾'}</span>
            <span className="theme-text">{t.labels[theme]}</span>
          </PreferenceToggle>
        </div>
      </div>
    </header>
  );
}
