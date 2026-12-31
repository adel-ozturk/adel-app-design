/* Inline this snippet in <head> immediately after <meta name="color-scheme">
 * and BEFORE stylesheets to prevent theme FOUC.
 * Replace STORAGE_KEY with your app's theme key (supports plain 'light'|'dark'|'system'
 * or a JSON state object containing settings.theme). */
(function () {
  var STORAGE_KEY = 'adel_app_theme';
  var pref = 'system';
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') {
      pref = raw;
    } else if (raw && raw.charAt(0) === '{') {
      var parsed = JSON.parse(raw);
      var t = parsed && parsed.settings && parsed.settings.theme;
      if (t === 'light' || t === 'dark' || t === 'system') pref = t;
    }
  } catch (_e) {}
  try {
    var isDark =
      pref === 'dark' ||
      (pref === 'system' &&
        window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches);
    var root = document.documentElement;
    root.setAttribute('data-theme', isDark ? 'dark' : 'light');
    root.setAttribute('data-theme-pref', pref);
    var csMeta = document.querySelector('meta[name="color-scheme"]');
    if (csMeta) csMeta.setAttribute('content', pref === 'system' ? 'light dark' : pref);
    var tcMeta = document.querySelector('meta[name="theme-color"]');
    if (tcMeta) tcMeta.setAttribute('content', isDark ? '#000000' : '#F2F2F7');
  } catch (_e) {}
})();
