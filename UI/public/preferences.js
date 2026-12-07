(() => {
  const root = document.documentElement;
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  let language;
  let theme;

  try {
    language = localStorage.getItem('kim-studio-language');
    theme = localStorage.getItem('kim-studio-theme');
  } catch {
    // Preferences still work for the current page when browser storage is blocked.
  }

  root.lang = language === 'en' ? 'en' : 'vi';
  root.dataset.theme = theme === 'light' || theme === 'dark' ? theme : systemTheme;
  root.dataset.themePreference = theme === 'light' || theme === 'dark' ? theme : 'system';
})();
