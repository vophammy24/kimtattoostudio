import React, { useEffect, useState } from 'react';
import { copy } from './i18n/content.js';
import HomePage from './pages/HomePage.jsx';
import PolicyPage from './pages/PolicyPage.jsx';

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

  useEffect(() => {
    document.title = page === 'home' ? 'KIM TATTOO STUDIO' : `${t.policies[page].title} | KIM TATTOO STUDIO`;
  }, [page, t]);

  return page === 'home'
    ? <HomePage t={t} preferences={preferences} />
    : <PolicyPage t={t} page={page} preferences={preferences} />;
}
