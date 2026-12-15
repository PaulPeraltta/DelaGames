'use client';

import { useCallback, useEffect, useState } from 'react';

export type ThemePreference = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'delagames-theme';

function applyThemeToDocument(pref: ThemePreference): void {
  const root = document.documentElement;
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = pref === 'dark' || (pref === 'system' && prefersDark);
  root.classList.toggle('dark', isDark);
}

export function useTheme() {
  const [preference, setPreference] = useState<ThemePreference>('system');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY) as ThemePreference | null;
      const initial: ThemePreference =
        saved === 'light' || saved === 'dark' || saved === 'system' ? saved : 'system';
      setPreference(initial);
      applyThemeToDocument(initial);
    } catch {
      applyThemeToDocument('system');
    }

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onSystemChange = () => {
      try {
        const current = (window.localStorage.getItem(STORAGE_KEY) as ThemePreference | null) ?? 'system';
        if (current === 'system') {
          applyThemeToDocument('system');
        }
      } catch {
        applyThemeToDocument('system');
      }
    };

    mq.addEventListener('change', onSystemChange);
    return () => mq.removeEventListener('change', onSystemChange);
  }, []);

  const setTheme = useCallback((next: ThemePreference) => {
    setPreference(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignorar errores de almacenamiento en modo privado restrictivo.
    }
    applyThemeToDocument(next);
  }, []);

  const cycleTheme = useCallback(() => {
    const order: ThemePreference[] = ['system', 'light', 'dark'];
    const next = order[(order.indexOf(preference) + 1) % order.length] ?? 'system';
    setTheme(next);
  }, [preference, setTheme]);

  return { preference, setTheme, cycleTheme };
}
