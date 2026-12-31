'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';

export type ThemeMode = 'dark' | 'light';

const MODE_KEY = 'llunori_theme';
const LEGACY_MODE_KEY = 'nuvellite_theme';

interface ThemeState {
  theme: ThemeMode;
}

const DEFAULT_STATE: ThemeState = { theme: 'dark' };

let state: ThemeState = DEFAULT_STATE;
let initialized = false;
const listeners = new Set<() => void>();

function applyToDocument(next: ThemeState) {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('light', next.theme === 'light');
  document.documentElement.classList.toggle('dark', next.theme === 'dark');
  document.documentElement.setAttribute('data-theme', next.theme);
}

function initFromStorage(): ThemeState {
  if (initialized || typeof window === 'undefined') return state;
  initialized = true;
  try {
    const mode =
      window.localStorage.getItem(MODE_KEY) ??
      window.localStorage.getItem(LEGACY_MODE_KEY);
    state = {
      theme: mode === 'light' ? 'light' : 'dark',
    };
    applyToDocument(state);
  } catch {
    // Storage unavailable (private mode): keep near-black dark default.
  }
  return state;
}

function setState(next: ThemeState) {
  state = next;
  applyToDocument(next);
  try {
    window.localStorage.setItem(MODE_KEY, next.theme);
  } catch {
    // Best-effort persistence.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): ThemeState {
  return initialized ? state : initFromStorage();
}

export function useTheme() {
  const current = useSyncExternalStore(subscribe, getSnapshot, () => DEFAULT_STATE);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const setTheme = (next: ThemeMode) => setState({ theme: next });
  const toggleTheme = () =>
    setState({ theme: state.theme === 'dark' ? 'light' : 'dark' });

  return {
    theme: current.theme,
    setTheme,
    toggleTheme,
    isDark: current.theme === 'dark',
    mounted,
  };
}
