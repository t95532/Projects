// Start the sample download early on Home only. Never replace an interactive app.
{
  const base = new URL('.', document.currentScript.src);
  if (location.pathname === base.pathname && !location.hash) {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'image';
    link.fetchPriority = 'high';
    link.href = new URL('templates/modern-preview.webp', base).href;
    document.head.append(link);
    const showHome = () => {
      const root = document.getElementById('root');
      const view = document.getElementById('first-view');
      if (view && root && !root.hasChildNodes() && location.pathname === base.pathname && !location.hash) {
        root.append(view.content);
      }
    };
    if (document.readyState === 'loading') {
      document.addEventListener('readystatechange', showHome, { once: true });
    } else showHome();
  }
}
