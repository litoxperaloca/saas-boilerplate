'use client';

import { useCallback, useEffect, useState } from 'react';
import { AppLocale, coerceLocale } from '@/lib/i18n';

export type SiteTheme = 'light' | 'dark';

const THEME_STORAGE_KEY = 'site-theme';
const LOCALE_STORAGE_KEY = 'site-locale';
const UPDATE_EVENT = 'site-preferences-updated';

const detectSystemTheme = (): SiteTheme => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

const readTheme = (): SiteTheme => {
  if (typeof window === 'undefined') return 'light';
  const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (stored === 'light' || stored === 'dark') return stored;
  return detectSystemTheme();
};

const applyTheme = (theme: SiteTheme) => {
  document.documentElement.setAttribute('data-theme', theme);
};

export function useSitePreferences() {
  const [theme, setThemeState] = useState<SiteTheme>(() => readTheme());
  const [locale, setLocaleState] = useState<AppLocale>(() => {
    if (typeof window === 'undefined') return coerceLocale(undefined);
    return coerceLocale(window.localStorage.getItem(LOCALE_STORAGE_KEY));
  });

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    const syncFromStorage = () => {
      const nextTheme = readTheme();
      const nextLocale = coerceLocale(window.localStorage.getItem(LOCALE_STORAGE_KEY));
      setThemeState(nextTheme);
      setLocaleState(nextLocale);
      applyTheme(nextTheme);
    };

    const onStorage = (event: StorageEvent) => {
      if (
        event.key === THEME_STORAGE_KEY ||
        event.key === LOCALE_STORAGE_KEY ||
        event.key === null
      ) {
        syncFromStorage();
      }
    };

    const onInternalUpdate = () => syncFromStorage();

    window.addEventListener('storage', onStorage);
    window.addEventListener(UPDATE_EVENT, onInternalUpdate);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(UPDATE_EVENT, onInternalUpdate);
    };
  }, []);

  const setTheme = useCallback((value: SiteTheme) => {
    setThemeState(value);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(THEME_STORAGE_KEY, value);
      window.dispatchEvent(new Event(UPDATE_EVENT));
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [setTheme, theme]);

  const setLocale = useCallback((value: AppLocale) => {
    const nextLocale = coerceLocale(value);
    setLocaleState(nextLocale);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, nextLocale);
      window.dispatchEvent(new Event(UPDATE_EVENT));
    }
  }, []);

  return {
    theme,
    locale,
    setTheme,
    toggleTheme,
    setLocale,
  };
}
