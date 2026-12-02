import { SITE } from './site';

export type Theme = 'dark' | 'light';

export const THEME_STORAGE_KEY = 'theme';
export const THEME_EVENT = 'themechange';

declare global {
  interface WindowEventMap {
    [THEME_EVENT]: CustomEvent<Theme>;
  }
}

export function getTheme(): Theme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', SITE.themeColor[theme]);
}

export function setTheme(theme: Theme, { persist = true, animate = true } = {}): void {
  if (theme === getTheme()) return;

  const motionOk = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
  if (animate && motionOk && 'startViewTransition' in document) {
    document.startViewTransition(() => applyTheme(theme));
  } else {
    applyTheme(theme);
  }

  if (persist) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Storage can be unavailable (privacy mode); the choice still applies for this page.
    }
  }
  window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: theme }));
}

export function toggleTheme(): void {
  setTheme(getTheme() === 'dark' ? 'light' : 'dark');
}
