(() => {
  const storageKey = 'gorev-defteri-theme';
  let theme = 'dark';
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === 'light' || saved === 'dark') theme = saved;
  } catch { /* Tema depolama kapalıyken de çalışır. */ }
  const apply = () => {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === 'dark' ? '#1b2839' : '#b8c7d5';
    const button = document.getElementById('theme-toggle');
    if (!button) return;
    button.setAttribute('aria-checked', String(theme === 'dark'));
    button.title = theme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç';
    document.getElementById('theme-label').textContent = theme === 'dark' ? 'Koyu tema' : 'Açık tema';
    document.getElementById('theme-icon').textContent = theme === 'dark' ? '☾' : '☀';
  };
  apply();
  document.addEventListener('DOMContentLoaded', () => {
    apply();
    document.getElementById('theme-toggle').addEventListener('click', () => {
      theme = theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(storageKey, theme); } catch { /* İsteğe bağlı kalıcılık. */ }
      apply();
    });
  });
  window.addEventListener('storage', event => {
    if (event.key === storageKey) { theme = event.newValue === 'light' ? 'light' : 'dark'; apply(); }
  });
})();
