import { getDirection, type Locale } from '@/integrations/i18n/config';
import type { FontSize, ThemeMode } from '@/stores/user-preferences';

export function applyThemeMode(theme: ThemeMode) {
  const root = document.documentElement;
  const isDark =
    theme === 'dark' ||
    (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  if (isDark) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

export function applyPrimaryColor(color: string) {
  const root = document.documentElement;
  root.style.setProperty('--primary', color);

  const hoverColor = adjustBrightness(color, -5);
  const activeColor = adjustBrightness(color, 10);
  root.style.setProperty('--primary-hover', hoverColor);
  root.style.setProperty('--primary-active', activeColor);
}

export function applyFontSize(size: FontSize) {
  const root = document.documentElement;
  const sizeMap: Record<FontSize, string> = {
    small: '14px',
    medium: '16px',
    large: '18px'
  };
  root.style.setProperty('--base-font-size', sizeMap[size]);
}

export function applyLanguageDirection(language: Locale) {
  const root = document.documentElement;
  root.dir = getDirection(language);
  root.lang = language;
}

function adjustBrightness(hex: string, percent: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const R = Math.max(0, Math.min(255, (num >> 16) + amt));
  const G = Math.max(0, Math.min(255, ((num >> 8) & 0x00ff) + amt));
  const B = Math.max(0, Math.min(255, (num & 0x0000ff) + amt));
  return `#${((1 << 24) | (R << 16) | (G << 8) | B).toString(16).slice(1)}`;
}

export interface UserPreferences {
  primaryColor: string;
  fontSize: FontSize;
  theme: ThemeMode;
  language: Locale;
}

export function applyAllPreferences(preferences: UserPreferences) {
  applyPrimaryColor(preferences.primaryColor);
  applyFontSize(preferences.fontSize);
  applyThemeMode(preferences.theme);
  applyLanguageDirection(preferences.language);
}
