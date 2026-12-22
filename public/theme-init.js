(function () {
  try {
    var root = document.documentElement;
    var raw = window.localStorage.getItem('bca6:v1:settings');
    var theme = 'dark';
    var fontScale = 100;
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        if (parsed.theme === 'light' || parsed.theme === 'dark' || parsed.theme === 'system') {
          theme = parsed.theme;
        }
        if (parsed.fontScale === 100 || parsed.fontScale === 110 || parsed.fontScale === 125) {
          fontScale = parsed.fontScale;
        }
      }
    }
    var resolved =
      theme === 'system'
        ? window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches
          ? 'light'
          : 'dark'
        : theme;
    if (resolved === 'light') {
      root.setAttribute('data-theme', 'light');
    } else {
      root.removeAttribute('data-theme');
    }
    if (fontScale !== 100) {
      root.style.fontSize = fontScale + '%';
    }
  } catch (_err) {
    // Keep default dark theme if storage is blocked or corrupt.
  }
})();
