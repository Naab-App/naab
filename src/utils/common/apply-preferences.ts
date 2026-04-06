import { type Locale, getDirection } from '@/integrations/i18n/config';
import type { FontSize, ThemeMode } from '@/stores/user-preferences';
import { persistThemeMode } from '@/utils/common/theme-storage';

export interface ColorTransitionCoords {
  x: number;
  y: number;
}

export type ForegroundOverride = 'auto' | 'dark' | 'light';

const DEFAULT_PRIMARY_COLOR = '#2e6acd';
const ACCENT_OVERRIDES_STYLE_ID = 'dms-accent-overrides';
const DISABLE_TRANSITIONS_STYLE_ID = 'dms-disable-transitions';
const HEX_COLOR_REGEX = /^[0-9a-fA-F]{6}$/;

function withoutTransitions(callback: () => void): void {
  if (typeof document === 'undefined') {
    callback();

    return;
  }

  const style = document.createElement('style');
  style.id = DISABLE_TRANSITIONS_STYLE_ID;
  style.textContent = '*, *::before, *::after { transition: none !important; }';
  document.head.appendChild(style);

  callback();

  if (document.body) {
    void document.body.offsetHeight;
  }

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      style.remove();
    });
  });
}

function getDocumentRoot(): HTMLElement | null {
  if (typeof document === 'undefined') {
    return null;
  }

  return document.documentElement;
}

function resolveIsDark(theme: ThemeMode): boolean {
  return (
    theme === 'dark' ||
    (theme === 'system' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches)
  );
}

function applyDarkModeClass(isDark: boolean): void {
  document.documentElement.classList.toggle('dark', isDark);
}

export function applyThemeMode(theme: ThemeMode) {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return;
  }

  void theme;
  const isDark = resolveIsDark('light');
  const isCurrentlyDark = document.documentElement.classList.contains('dark');
  persistThemeMode('light');
  document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';

  if (isDark === isCurrentlyDark) {
    return;
  }

  withoutTransitions(() => {
    applyDarkModeClass(isDark);
  });
}

/** Removes legacy `dark-scheme-*` classes from persisted HTML class lists. */
export function stripLegacyDarkSchemeClasses(): void {
  if (typeof document === 'undefined') {
    return;
  }

  const root = document.documentElement;
  for (const cls of [...root.classList]) {
    if (cls.startsWith('dark-scheme-')) {
      root.classList.remove(cls);
    }
  }
}

export function applyPrimaryColor(
  color: string,
  foregroundOverride: ForegroundOverride = 'auto'
) {
  const root = getDocumentRoot();
  if (!root) {
    return;
  }

  root.style.setProperty('--primary', color);

  const foreground =
    foregroundOverride === 'dark'
      ? FOREGROUND_DARK
      : foregroundOverride === 'light'
        ? FOREGROUND_LIGHT
        : computeContrastForeground(color);
  root.style.setProperty('--primary-foreground', foreground);

  const hoverColor = adjustBrightness(color, -5);
  const activeColor = adjustBrightness(color, 10);
  root.style.setProperty('--primary-hover', hoverColor);
  root.style.setProperty('--primary-active', activeColor);

  applyAccentPalette(color);
  syncPwaThemeColor();
}

export function applyPrimaryColorWithTransition(
  color: string,
  _coords?: ColorTransitionCoords,
  foregroundOverride: ForegroundOverride = 'auto'
): void {
  withoutTransitions(() => {
    applyPrimaryColor(color, foregroundOverride);
  });
}

export function applyFontSize(size: FontSize) {
  const root = getDocumentRoot();
  if (!root) {
    return;
  }

  root.dataset.fontSize = size;
}

export function applyReduceMotion(reduce: boolean) {
  const root = getDocumentRoot();
  if (!root) {
    return;
  }

  if (reduce) {
    root.dataset.reduceMotion = 'true';
  } else {
    delete root.dataset.reduceMotion;
  }
}

export function applyLanguageDirection(language: Locale) {
  const root = getDocumentRoot();
  if (!root) {
    return;
  }

  root.dir = getDirection(language);
  root.lang = language;
}

const FOREGROUND_LIGHT = '#ffffff';
const FOREGROUND_DARK = '#000000';
const WHITE_LUMINANCE = 1.0;
const MIN_WHITE_CONTRAST_RATIO = 3.0;

function srgbChannelToLinear(channel: number): number {
  const normalized = channel / 255;

  return normalized <= 0.03928
    ? normalized / 12.92
    : ((normalized + 0.055) / 1.055) ** 2.4;
}

function getRelativeLuminance(rgb: Rgb): number {
  return (
    0.2126 * srgbChannelToLinear(rgb.r) +
    0.7152 * srgbChannelToLinear(rgb.g) +
    0.0722 * srgbChannelToLinear(rgb.b)
  );
}

function getContrastRatio(luminance1: number, luminance2: number): number {
  const lighter = Math.max(luminance1, luminance2);
  const darker = Math.min(luminance1, luminance2);

  return (lighter + 0.05) / (darker + 0.05);
}

function computeContrastForeground(hex: string): string {
  const rgb = parseHexColor(hex);
  if (!rgb) return FOREGROUND_LIGHT;

  const bgLuminance = getRelativeLuminance(rgb);
  const whiteContrast = getContrastRatio(WHITE_LUMINANCE, bgLuminance);

  return whiteContrast >= MIN_WHITE_CONTRAST_RATIO
    ? FOREGROUND_LIGHT
    : FOREGROUND_DARK;
}

export function getContrastForeground(hex: string): string {
  return computeContrastForeground(hex);
}

function adjustBrightness(hex: string, percent: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const R = Math.max(0, Math.min(255, (num >> 16) + amt));
  const G = Math.max(0, Math.min(255, ((num >> 8) & 0x00ff) + amt));
  const B = Math.max(0, Math.min(255, (num & 0x0000ff) + amt));

  return `#${((1 << 24) | (R << 16) | (G << 8) | B).toString(16).slice(1)}`;
}

interface AccentPalette {
  light: {
    primaryLight: string;
    primaryLightActive: string;
    secondary: string;
    secondaryHover: string;
    secondaryActive: string;
    secondaryForeground: string;
    textStatePrimary: string;
  };
  dark: {
    primaryLight: string;
    primaryLightActive: string;
    secondary: string;
    secondaryHover: string;
    secondaryActive: string;
    secondaryForeground: string;
    textStatePrimary: string;
  };
}

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function applyAccentPalette(primary: string) {
  const normalizedPrimary = normalizeHexColor(primary);
  const shouldClearOverrides =
    !normalizedPrimary || normalizedPrimary === DEFAULT_PRIMARY_COLOR;
  if (shouldClearOverrides) {
    clearAccentOverrides();

    return;
  }

  const palette = buildAccentPalette(normalizedPrimary);
  if (!palette) {
    clearAccentOverrides();

    return;
  }

  const cssText = buildAccentOverridesCss(palette);
  setAccentOverrides(cssText);
}

function buildAccentPalette(primary: string): AccentPalette | null {
  const primaryRgb = parseHexColor(primary);
  if (!primaryRgb) {
    return null;
  }

  const white: Rgb = { r: 255, g: 255, b: 255 };
  const black: Rgb = { r: 0, g: 0, b: 0 };
  const darkBase: Rgb = { r: 11, g: 13, b: 17 };
  const darkSecondaryBase: Rgb = { r: 22, g: 26, b: 34 };
  const darkSecondaryHoverBase: Rgb = { r: 28, g: 32, b: 42 };
  const darkSecondaryActiveBase: Rgb = { r: 34, g: 40, b: 54 };

  const lightPrimaryLight = rgbToHex(mixRgb(primaryRgb, white, 0.9));
  const lightPrimaryLightActive = rgbToHex(mixRgb(primaryRgb, white, 0.8));

  const darkPrimaryLight = rgbToHex(mixRgb(primaryRgb, darkBase, 0.85));
  const darkPrimaryLightActive = rgbToHex(mixRgb(primaryRgb, darkBase, 0.75));

  const lightSecondary = rgbToHex(mixRgb(primaryRgb, white, 0.93));
  const lightSecondaryHover = rgbToHex(mixRgb(primaryRgb, white, 0.91));
  const lightSecondaryActive = rgbToHex(mixRgb(primaryRgb, white, 0.89));
  const lightSecondaryForeground = rgbToHex(mixRgb(primaryRgb, black, 0.25));

  const darkSecondary = rgbToHex(mixRgb(darkSecondaryBase, primaryRgb, 0.08));
  const darkSecondaryHover = rgbToHex(
    mixRgb(darkSecondaryHoverBase, primaryRgb, 0.1)
  );
  const darkSecondaryActive = rgbToHex(
    mixRgb(darkSecondaryActiveBase, primaryRgb, 0.12)
  );
  const darkSecondaryForeground = rgbToHex(mixRgb(primaryRgb, white, 0.75));

  return {
    light: {
      primaryLight: lightPrimaryLight,
      primaryLightActive: lightPrimaryLightActive,
      secondary: lightSecondary,
      secondaryHover: lightSecondaryHover,
      secondaryActive: lightSecondaryActive,
      secondaryForeground: lightSecondaryForeground,
      textStatePrimary: lightSecondaryForeground
    },
    dark: {
      primaryLight: darkPrimaryLight,
      primaryLightActive: darkPrimaryLightActive,
      secondary: darkSecondary,
      secondaryHover: darkSecondaryHover,
      secondaryActive: darkSecondaryActive,
      secondaryForeground: darkSecondaryForeground,
      textStatePrimary: darkSecondaryForeground
    }
  };
}

function buildAccentOverridesCss(palette: AccentPalette) {
  return `
:root {
  --primary-light: ${palette.light.primaryLight};
  --primary-light-active: ${palette.light.primaryLightActive};
  --secondary: ${palette.light.secondary};
  --secondary-hover: ${palette.light.secondaryHover};
  --secondary-active: ${palette.light.secondaryActive};
  --secondary-foreground: ${palette.light.secondaryForeground};
  --text-state-primary: ${palette.light.textStatePrimary};
}

.dark {
  --primary-light: ${palette.dark.primaryLight};
  --primary-light-active: ${palette.dark.primaryLightActive};
  --secondary: ${palette.dark.secondary};
  --secondary-hover: ${palette.dark.secondaryHover};
  --secondary-active: ${palette.dark.secondaryActive};
  --secondary-foreground: ${palette.dark.secondaryForeground};
  --text-state-primary: ${palette.dark.textStatePrimary};
}
`.trim();
}

function setAccentOverrides(cssText: string) {
  if (typeof document === 'undefined') {
    return;
  }

  const head = document.head;
  if (!head) {
    return;
  }

  const existing = document.getElementById(ACCENT_OVERRIDES_STYLE_ID);
  if (existing && existing instanceof HTMLStyleElement) {
    existing.textContent = cssText;

    return;
  }

  const style = document.createElement('style');
  style.id = ACCENT_OVERRIDES_STYLE_ID;
  style.type = 'text/css';
  style.textContent = cssText;
  head.appendChild(style);
}

function clearAccentOverrides() {
  if (typeof document === 'undefined') {
    return;
  }

  document.getElementById(ACCENT_OVERRIDES_STYLE_ID)?.remove();
}

function normalizeHexColor(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed.startsWith('#')) {
    return null;
  }

  const raw = trimmed.slice(1);
  if (raw.length === 3) {
    const r = raw[0];
    const g = raw[1];
    const b = raw[2];

    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }

  if (raw.length === 6) {
    const isValid = HEX_COLOR_REGEX.test(raw);
    if (!isValid) {
      return null;
    }

    return `#${raw}`.toLowerCase();
  }

  return null;
}

function parseHexColor(hex: string): Rgb | null {
  const normalized = normalizeHexColor(hex);
  if (!normalized) {
    return null;
  }

  const value = normalized.slice(1);
  const num = Number.parseInt(value, 16);
  if (Number.isNaN(num)) {
    return null;
  }

  return {
    r: (num >> 16) & 0xff,
    g: (num >> 8) & 0xff,
    b: num & 0xff
  };
}

function mixRgb(a: Rgb, b: Rgb, amount: number): Rgb {
  const t = Math.max(0, Math.min(1, amount));

  return {
    r: Math.round(a.r * (1 - t) + b.r * t),
    g: Math.round(a.g * (1 - t) + b.g * t),
    b: Math.round(a.b * (1 - t) + b.b * t)
  };
}

function rgbToHex(rgb: Rgb): string {
  const clamp = (value: number) =>
    Math.max(0, Math.min(255, Math.round(value)));
  const r = clamp(rgb.r).toString(16).padStart(2, '0');
  const g = clamp(rgb.g).toString(16).padStart(2, '0');
  const b = clamp(rgb.b).toString(16).padStart(2, '0');

  return `#${r}${g}${b}`;
}

export const PWA_THEME_COLOR = '#0a0a0a';

export function resolvePwaThemeColorFromPrimary(_primaryInput: string): string {
  return PWA_THEME_COLOR;
}

export function syncPwaThemeColor(): void {
  if (typeof document === 'undefined') {
    return;
  }

  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute('name', 'theme-color');
    document.head.appendChild(meta);
  }

  meta.setAttribute('content', PWA_THEME_COLOR);
}

export interface UserPreferences {
  primaryColor: string;
  foregroundOverride: ForegroundOverride;
  fontSize: FontSize;
  theme: ThemeMode;
  language: Locale;
  reduceMotion: boolean;
}

export function applyAllPreferences(preferences: UserPreferences) {
  applyPrimaryColor(preferences.primaryColor, preferences.foregroundOverride);
  applyFontSize(preferences.fontSize);
  applyThemeMode(preferences.theme);
  applyLanguageDirection(preferences.language);
  applyReduceMotion(preferences.reduceMotion);
}
