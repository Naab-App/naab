import type {
  AccentPalette,
  ColorTransitionCoords,
  ForegroundOverride,
  Rgb
} from '@/@types/common/utils/apply-preferences';
import { PWA_THEME_COLOR } from '@/constants/common/pwa';
import type { FontSize } from '@/stores/user-preferences';
import {
  contrastRatio,
  mixSrgb,
  parseHexColor,
  rgbToHex
} from '@/utils/common/accessible-accent-text';

export type { ColorTransitionCoords, ForegroundOverride };

const DEFAULT_PRIMARY_COLOR = '#2e6acd';
const ACCENT_OVERRIDES_STYLE_ID = 'dms-accent-overrides';
const DISABLE_TRANSITIONS_STYLE_ID = 'dms-disable-transitions';
const FOREGROUND_LIGHT = '#ffffff';
const FOREGROUND_DARK = '#000000';
const MIN_WHITE_CONTRAST_RATIO = 2.0;
const WHITE_RGB: Rgb = { r: 255, g: 255, b: 255 };
const BLACK_RGB: Rgb = { r: 0, g: 0, b: 0 };

const ACCENT_CSS_VARS = [
  ['primaryLight', '--primary-light'],
  ['primaryLightActive', '--primary-light-active'],
  ['secondary', '--secondary'],
  ['secondaryHover', '--secondary-hover'],
  ['secondaryActive', '--secondary-active'],
  ['secondaryForeground', '--secondary-foreground'],
  ['textStatePrimary', '--text-state-primary']
] as const satisfies readonly (readonly [keyof AccentPalette, string])[];

function getDocumentRoot(): HTMLElement | null {
  return typeof document === 'undefined' ? null : document.documentElement;
}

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
  void document.body?.offsetHeight;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => style.remove());
  });
}

function parseHexRgb(input: string): Rgb | null {
  const trimmed = input.trim();
  return trimmed.startsWith('#') ? parseHexColor(trimmed) : null;
}

function resolveForeground(
  color: string,
  override: ForegroundOverride
): string {
  if (override === 'dark') return FOREGROUND_DARK;
  if (override === 'light') return FOREGROUND_LIGHT;
  const rgb = parseHexRgb(color);
  return !rgb || contrastRatio(WHITE_RGB, rgb) >= MIN_WHITE_CONTRAST_RATIO
    ? FOREGROUND_LIGHT
    : FOREGROUND_DARK;
}

function adjustBrightness(hex: string, percent: number): string {
  const rgb = parseHexRgb(hex);
  if (!rgb) return hex;
  const amt = Math.round(2.55 * percent);
  return rgbToHex({ r: rgb.r + amt, g: rgb.g + amt, b: rgb.b + amt });
}

function buildAccentPalette(primaryRgb: Rgb): AccentPalette {
  const mixHex = (a: Rgb, b: Rgb, amount: number) =>
    rgbToHex(mixSrgb(a, b, amount));
  const lightSecondaryForeground = mixHex(primaryRgb, BLACK_RGB, 0.25);

  return {
    primaryLight: mixHex(primaryRgb, WHITE_RGB, 0.9),
    primaryLightActive: mixHex(primaryRgb, WHITE_RGB, 0.8),
    secondary: mixHex(primaryRgb, WHITE_RGB, 0.93),
    secondaryHover: mixHex(primaryRgb, WHITE_RGB, 0.91),
    secondaryActive: mixHex(primaryRgb, WHITE_RGB, 0.89),
    secondaryForeground: lightSecondaryForeground,
    textStatePrimary: lightSecondaryForeground
  };
}

function setAccentOverrides(palette: AccentPalette): void {
  if (typeof document === 'undefined') return;

  const cssText = `:root {\n${ACCENT_CSS_VARS.map(
    ([key, property]) => `  ${property}: ${palette[key]};`
  ).join('\n')}\n}`;

  const existing = document.getElementById(ACCENT_OVERRIDES_STYLE_ID);
  if (existing instanceof HTMLStyleElement) {
    existing.textContent = cssText;
    return;
  }

  const style = document.createElement('style');
  style.id = ACCENT_OVERRIDES_STYLE_ID;
  style.textContent = cssText;
  document.head.appendChild(style);
}

function clearAccentOverrides(): void {
  document.getElementById(ACCENT_OVERRIDES_STYLE_ID)?.remove();
}

function applyAccentPalette(primary: string): void {
  const primaryRgb = parseHexRgb(primary);
  const normalized = primaryRgb ? rgbToHex(primaryRgb) : null;

  if (!normalized || normalized === DEFAULT_PRIMARY_COLOR) {
    clearAccentOverrides();
    return;
  }

  setAccentOverrides(buildAccentPalette(primaryRgb));
}

function syncPwaThemeColor(): void {
  if (typeof document === 'undefined') return;

  const meta =
    document.querySelector<HTMLMetaElement>('meta[name="theme-color"]') ??
    document.head.appendChild(
      Object.assign(document.createElement('meta'), { name: 'theme-color' })
    );
  meta.content = PWA_THEME_COLOR;
}

export function ensureLightAppearance(): void {
  const root = getDocumentRoot();
  if (!root) return;

  const legacyDark = [...root.classList].filter((cls) =>
    cls.startsWith('dark-scheme-')
  );
  if (
    !root.classList.contains('dark') &&
    legacyDark.length === 0 &&
    root.style.colorScheme === 'light'
  ) {
    return;
  }

  withoutTransitions(() => {
    root.classList.remove('dark', ...legacyDark);
    root.style.colorScheme = 'light';
  });
}

export function applyPrimaryColor(
  color: string,
  foregroundOverride: ForegroundOverride = 'auto'
): void {
  const root = getDocumentRoot();
  if (!root) return;

  root.style.setProperty('--primary', color);
  root.style.setProperty(
    '--primary-foreground',
    resolveForeground(color, foregroundOverride)
  );
  root.style.setProperty('--primary-hover', adjustBrightness(color, -5));
  root.style.setProperty('--primary-active', adjustBrightness(color, 10));
  applyAccentPalette(color);
  syncPwaThemeColor();
}

export function applyPrimaryColorWithoutTransitions(
  color: string,
  foregroundOverride: ForegroundOverride = 'auto'
): void {
  withoutTransitions(() => applyPrimaryColor(color, foregroundOverride));
}

export function applyFontSize(size: FontSize): void {
  const root = getDocumentRoot();
  if (root) root.dataset.fontSize = size;
}

export function getContrastForeground(hex: string): string {
  return resolveForeground(hex, 'auto');
}
