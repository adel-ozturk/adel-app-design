/* Inline this snippet in <head> BEFORE stylesheets to prevent theme FOUC.
 * Replace STORAGE_KEY (and optional LEGACY_THEME_KEY) with your app's keys. */
(function () {
  try {
    var STORAGE_KEY = 'app_state_v1';
    var LEGACY_THEME_KEY = '';
    var pref = 'system';
    var raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      var parsed = JSON.parse(raw);
      var t = parsed && parsed.settings && parsed.settings.theme;
      if (t === 'light' || t === 'dark' || t === 'system') pref = t;
    } else if (LEGACY_THEME_KEY) {
      var legacy = localStorage.getItem(LEGACY_THEME_KEY);
      if (legacy === 'light' || legacy === 'dark') pref = legacy;
    }
    var isDark =
      pref === 'dark' ||
      (pref === 'system' &&
        window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme-pref', pref);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDark ? '#000000' : '#F2F2F7');
  } catch (_e) {}
})();
