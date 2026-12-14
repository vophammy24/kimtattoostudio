import React, { lazy, Suspense, useEffect, useState } from 'react';
import { copy, styleNames } from './i18n/content.js';
import BackToTop from './components/layout/BackToTop.jsx';
import AdminPage from './pages/AdminPage.jsx';
import HomePage from './pages/HomePage.jsx';
import PolicyPage from './pages/PolicyPage.jsx';
import StylesPage from './pages/StylesPage.jsx';

const BookingPage = lazy(() => import('./pages/BookingPage.jsx'));

function usePreferences() {
  const root = document.documentElement;
  const [language, setLanguage] = useState(root.lang);
  const [theme, setTheme] = useState(root.dataset.theme);

  useEffect(() => {
    const system = window.matchMedia('(prefers-color-scheme: dark)');
    function onChange(event) {
      if (root.dataset.themePreference !== 'system') return;
      const value = event.matches ? 'dark' : 'light';
      root.dataset.theme = value;
      setTheme(value);
    }
    system.addEventListener('change', onChange);
    return () => system.removeEventListener('change', onChange);
  }, [root]);

  function select(kind, value) {
    if (kind === 'language') {
      root.lang = value;
      setLanguage(value);
    } else {
      root.dataset.theme = value;
      root.dataset.themePreference = value;
      setTheme(value);
    }
    try {
      localStorage.setItem(`kim-studio-${kind}`, value);
    } catch {
      // The new preference still applies to the current page.
    }
  }

  return { language, theme, select };
}

export default function App({ page }) {
  const preferences = usePreferences();
  const t = copy[preferences.language];
  const style = document.body.dataset.style;

  useEffect(() => {
    const title = { admin: t.admin.title, booking: t.form.title, styles: styleNames[style] ?? t.gallery.title,
      privacy: t.policies.privacy.title, terms: t.policies.terms.title }[page];
    document.title = title ? `${title} | KIM TATTOO STUDIO` : 'KIM TATTOO STUDIO';
  }, [page, style, t]);

  let content;
  if (page === 'admin') content = <AdminPage t={t} preferences={preferences} />;
  else if (page === 'booking') content = <Suspense fallback={null}><BookingPage t={t} preferences={preferences} /></Suspense>;
  else if (page === 'styles') content = <StylesPage t={t} preferences={preferences} style={style} />;
  else if (page === 'home') content = <HomePage t={t} preferences={preferences} />;
  else content = <PolicyPage t={t} page={page} preferences={preferences} />;

  return <><BackToTop label={t.labels.backToTop} />{content}</>;
}
