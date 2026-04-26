import type {
  AccentPalette,
  ColorTransitionCoords,
  ForegroundOverride,
  Rgb
} from '@/@types/common/utils/apply-preferences';
import { PWA_THEME_COLOR } from '@/constants/common/pwa';
import type { FontSize, ThemeMode } from '@/stores/user-preferences';
import {
  contrastRatio,
  mixSrgb,
  parseHexColor,
  rgbToHex
} from '@/utils/common/accessible-accent-text';
import { persistThemeMode } from '@/utils/common/theme-storage';

export type {
  ColorTransitionCoords,
  ForegroundOverride
} from '@/@types/common/utils/apply-preferences';

const DEFAULT_PRIMARY_COLOR = '#2e6acd';
const ACCENT_OVERRIDES_STYLE_ID = 'dms-accent-overrides';
const DISABLE_TRANSITIONS_STYLE_ID = 'dms-disable-transitions';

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
  return typeof document === 'undefined' ? null : document.documentElement;
}

export function applyThemeMode(_theme: ThemeMode) {
  if (typeof document === 'undefined') {
    return;
  }

  const root = document.documentElement;
  const isCurrentlyDark = root.classList.contains('dark');
  persistThemeMode('light');
  root.style.colorScheme = 'light';

  if (!isCurrentlyDark) {
    return;
  }

  withoutTransitions(() => {
    root.classList.remove('dark');
  });
}

/** Removes legacy `dark-scheme-*` classes from persisted HTML class lists. */
export function stripLegacyDarkSchemeClasses(): void {
  if (typeof document === 'undefined') {
    return;
  }

  const root = document.documentElement;
  [...root.classList]
    .filter((cls) => cls.startsWith('dark-scheme-'))
    .forEach((cls) => root.classList.remove(cls));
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

  root.style.setProperty('--primary-hover', adjustBrightness(color, -5));
  root.style.setProperty('--primary-active', adjustBrightness(color, 10));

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

const FOREGROUND_LIGHT = '#ffffff';
const FOREGROUND_DARK = '#000000';
const MIN_WHITE_CONTRAST_RATIO = 2.0;
const WHITE_RGB: Rgb = { r: 255, g: 255, b: 255 };
const BLACK_RGB: Rgb = { r: 0, g: 0, b: 0 };
const DARK_BASE_RGB: Rgb = { r: 11, g: 13, b: 17 };
const DARK_SECONDARY_BASE_RGB: Rgb = { r: 22, g: 26, b: 34 };
const DARK_SECONDARY_HOVER_RGB: Rgb = { r: 28, g: 32, b: 42 };
const DARK_SECONDARY_ACTIVE_RGB: Rgb = { r: 34, g: 40, b: 54 };

function computeContrastForeground(hex: string): string {
  const rgb = parseStrictHexColor(hex);

  return !rgb || contrastRatio(WHITE_RGB, rgb) >= MIN_WHITE_CONTRAST_RATIO
    ? FOREGROUND_LIGHT
    : FOREGROUND_DARK;
}

export function getContrastForeground(hex: string): string {
  return computeContrastForeground(hex);
}

function adjustBrightness(hex: string, percent: number): string {
  const rgb = parseStrictHexColor(hex);
  if (!rgb) return hex;

  const amt = Math.round(2.55 * percent);

  return rgbToHex({ r: rgb.r + amt, g: rgb.g + amt, b: rgb.b + amt });
}

function applyAccentPalette(primary: string) {
  const normalizedPrimary = normalizeHexColor(primary);
  if (!normalizedPrimary || normalizedPrimary === DEFAULT_PRIMARY_COLOR) {
    clearAccentOverrides();

    return;
  }

  const palette = buildAccentPalette(normalizedPrimary);
  if (palette) {
    setAccentOverrides(buildAccentOverridesCss(palette));
  } else {
    clearAccentOverrides();
  }
}

function buildAccentPalette(primary: string): AccentPalette | null {
  const primaryRgb = parseStrictHexColor(primary);
  if (!primaryRgb) {
    return null;
  }

  const mixHex = (a: Rgb, b: Rgb, amount: number) =>
    rgbToHex(mixSrgb(a, b, amount));
  const lightSecondaryForeground = mixHex(primaryRgb, BLACK_RGB, 0.25);
  const darkSecondaryForeground = mixHex(primaryRgb, WHITE_RGB, 0.75);

  return {
    light: {
      primaryLight: mixHex(primaryRgb, WHITE_RGB, 0.9),
      primaryLightActive: mixHex(primaryRgb, WHITE_RGB, 0.8),
      secondary: mixHex(primaryRgb, WHITE_RGB, 0.93),
      secondaryHover: mixHex(primaryRgb, WHITE_RGB, 0.91),
      secondaryActive: mixHex(primaryRgb, WHITE_RGB, 0.89),
      secondaryForeground: lightSecondaryForeground,
      textStatePrimary: lightSecondaryForeground
    },
    dark: {
      primaryLight: mixHex(primaryRgb, DARK_BASE_RGB, 0.85),
      primaryLightActive: mixHex(primaryRgb, DARK_BASE_RGB, 0.75),
      secondary: mixHex(DARK_SECONDARY_BASE_RGB, primaryRgb, 0.08),
      secondaryHover: mixHex(DARK_SECONDARY_HOVER_RGB, primaryRgb, 0.1),
      secondaryActive: mixHex(DARK_SECONDARY_ACTIVE_RGB, primaryRgb, 0.12),
      secondaryForeground: darkSecondaryForeground,
      textStatePrimary: darkSecondaryForeground
    }
  };
}

const ACCENT_CSS_VARS = [
  ['primaryLight', '--primary-light'],
  ['primaryLightActive', '--primary-light-active'],
  ['secondary', '--secondary'],
  ['secondaryHover', '--secondary-hover'],
  ['secondaryActive', '--secondary-active'],
  ['secondaryForeground', '--secondary-foreground'],
  ['textStatePrimary', '--text-state-primary']
] as const satisfies readonly (readonly [
  keyof AccentPalette['light'],
  string
])[];

function buildAccentOverridesCss(palette: AccentPalette) {
  return (
    [
      [':root', palette.light],
      ['.dark', palette.dark]
    ] as const
  )
    .map(
      ([selector, colors]) =>
        `${selector} {\n${ACCENT_CSS_VARS.map(
          ([key, property]) => `  ${property}: ${colors[key]};`
        ).join('\n')}\n}`
    )
    .join('\n\n');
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
  if (typeof document !== 'undefined') {
    document.getElementById(ACCENT_OVERRIDES_STYLE_ID)?.remove();
  }
}

function normalizeHexColor(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed.startsWith('#')) return null;

  const rgb = parseHexColor(trimmed);

  return rgb ? rgbToHex(rgb) : null;
}

function parseStrictHexColor(hex: string): Rgb | null {
  return hex.trim().startsWith('#') ? parseHexColor(hex) : null;
}

export { PWA_THEME_COLOR } from '@/constants/common/pwa';

export function syncPwaThemeColor(): void {
  if (typeof document === 'undefined') {
    return;
  }

  const meta =
    document.querySelector<HTMLMetaElement>('meta[name="theme-color"]') ??
    document.head.appendChild(
      Object.assign(document.createElement('meta'), { name: 'theme-color' })
    );

  meta.content = PWA_THEME_COLOR;
}
