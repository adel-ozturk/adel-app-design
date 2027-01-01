import { useEffect, useState, useCallback } from 'react';

const ORDER = ['system', 'light', 'dark'];

function readPref(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
    if (raw && raw.charAt(0) === '{') {
      const parsed = JSON.parse(raw);
      const t = parsed?.settings?.theme;
      if (t === 'light' || t === 'dark' || t === 'system') return t;
    }
  } catch {}
  return 'system';
}

function writePref(storageKey, pref) {
  try {
    const existing = localStorage.getItem(storageKey);
    if (existing && existing.charAt(0) === '{') {
      const parsed = JSON.parse(existing);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        if (!parsed.settings || typeof parsed.settings !== 'object' || Array.isArray(parsed.settings)) {
          parsed.settings = {};
        }
        parsed.settings.theme = pref;
        localStorage.setItem(storageKey, JSON.stringify(parsed));
        return;
      }
    }
    if (pref === 'system') localStorage.removeItem(storageKey);
    else localStorage.setItem(storageKey, pref);
  } catch {}
}

function resolvePref(pref) {
  if (pref === 'dark' || pref === 'light') return pref;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function useTheme(storageKey = 'adel_app_theme') {
  const [preference, setPreference] = useState(() => readPref(storageKey));
  const [resolved, setResolved] = useState(() => resolvePref(readPref(storageKey)));

  const apply = useCallback((pref) => {
    const nextResolved = resolvePref(pref);
    const root = document.documentElement;
    root.setAttribute('data-theme', nextResolved);
    root.setAttribute('data-theme-pref', pref);
    document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', pref === 'system' ? 'light dark' : pref);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', nextResolved === 'dark' ? '#000000' : '#F2F2F7');
    setResolved(nextResolved);
  }, []);

  useEffect(() => {
    apply(preference);
    writePref(storageKey, preference);
  }, [preference, storageKey, apply]);

  useEffect(() => {
    const mql = window.matchMedia?.('(prefers-color-scheme: dark)');
    const onMedia = () => { if (preference === 'system') apply('system'); };
    const onStorage = (e) => {
      if (e.key === storageKey || e.key === null) setPreference(readPref(storageKey));
    };
    mql?.addEventListener('change', onMedia);
    window.addEventListener('storage', onStorage);
    return () => {
      mql?.removeEventListener('change', onMedia);
      window.removeEventListener('storage', onStorage);
    };
  }, [preference, storageKey, apply]);

  const cycle = useCallback(() => {
    setPreference((p) => ORDER[(ORDER.indexOf(p) + 1) % ORDER.length]);
  }, []);

  return { preference, resolved, setPreference, cycle };
}
