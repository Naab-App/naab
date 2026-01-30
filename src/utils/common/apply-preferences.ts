import { type Locale, getDirection } from '@/integrations/i18n/config';

import type { FontSize, ThemeMode } from '@/stores/user-preferences';

export interface ColorTransitionCoords {
  x: number;
  y: number;
}

interface ViewTransition {
  ready: Promise<void>;
  finished: Promise<void>;
  updateCallbackDone: Promise<void>;
}

declare global {
  interface Document {
    startViewTransition?: (callback: () => void | Promise<void>) => ViewTransition;
  }
}

const THEME_TRANSITION_CLASS = 'theme-transitioning';
let themeTransitionToken = 0;

const DEFAULT_PRIMARY_COLOR = '#2e6acd';
const ACCENT_OVERRIDES_STYLE_ID = 'dms-accent-overrides';

export function withThemeTransition(action: () => void) {
  if (typeof document === 'undefined') {
    action();
    return;
  }

  const root = document.documentElement;
  if (!root) {
    action();
    return;
  }

  root.classList.add(THEME_TRANSITION_CLASS);
  const currentToken = ++themeTransitionToken;

  try {
    action();
  } finally {
    setTimeout(() => {
      if (currentToken === themeTransitionToken) {
        root.classList.remove(THEME_TRANSITION_CLASS);
      }
    }, 350);
  }
}

export function applyThemeMode(theme: ThemeMode) {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return;
  }

  withThemeTransition(() => {
    const root = document.documentElement;
    const isDark =
      theme === 'dark' ||
      (theme === 'system' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches);

    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  });
}

export function applyPrimaryColor(color: string) {
  if (typeof document === 'undefined') {
    return;
  }

  const root = document.documentElement;
  if (!root) {
    return;
  }

  root.style.setProperty('--primary', color);

  const hoverColor = adjustBrightness(color, -5);
  const activeColor = adjustBrightness(color, 10);
  root.style.setProperty('--primary-hover', hoverColor);
  root.style.setProperty('--primary-active', activeColor);

  applyAccentPalette(color);
}

const COLOR_TRANSITION_STYLE_ID = 'dms-color-transition-styles';
const COLOR_TRANSITION_DURATION = 500;

function supportsViewTransitions(): boolean {
  return (
    typeof document !== 'undefined' &&
    typeof document.startViewTransition === 'function'
  );
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function injectTransitionStyles(): HTMLStyleElement {
  const existing = document.getElementById(COLOR_TRANSITION_STYLE_ID);
  if (existing instanceof HTMLStyleElement) {
    return existing;
  }

  const style = document.createElement('style');
  style.id = COLOR_TRANSITION_STYLE_ID;
  style.textContent = `
    ::view-transition-old(root),
    ::view-transition-new(root) {
      animation: none;
      mix-blend-mode: normal;
    }
    ::view-transition-new(root) {
      filter: blur(3px);
    }
  `;
  document.head.appendChild(style);
  return style;
}

function removeTransitionStyles() {
  const existing = document.getElementById(COLOR_TRANSITION_STYLE_ID);
  existing?.remove();
}

export async function applyPrimaryColorWithTransition(
  color: string,
  coords?: ColorTransitionCoords
): Promise<void> {
  if (!coords || !supportsViewTransitions() || prefersReducedMotion()) {
    applyPrimaryColor(color);
    return;
  }

  injectTransitionStyles();

  const transition = document.startViewTransition!(() => {
    applyPrimaryColor(color);
  });

  try {
    await transition.ready;

    const maxRadius = Math.hypot(
      Math.max(coords.x, window.innerWidth - coords.x),
      Math.max(coords.y, window.innerHeight - coords.y)
    );

    document.documentElement.animate(
      {
        clipPath: [
          `circle(0px at ${coords.x}px ${coords.y}px)`,
          `circle(${maxRadius}px at ${coords.x}px ${coords.y}px)`
        ]
      },
      {
        duration: COLOR_TRANSITION_DURATION,
        easing: 'ease-out',
        pseudoElement: '::view-transition-new(root)'
      }
    );

    await transition.finished;
  } finally {
    removeTransitionStyles();
  }
}

export function applyFontSize(size: FontSize) {
  const root = document.documentElement;
  root.dataset.fontSize = size;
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

type AccentPalette = {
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
};

type Rgb = { r: number; g: number; b: number };

function applyAccentPalette(primary: string) {
  const normalizedPrimary = normalizeHexColor(primary);
  if (!normalizedPrimary) {
    clearAccentOverrides();
    return;
  }

  if (normalizedPrimary === DEFAULT_PRIMARY_COLOR) {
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
  const darkBase: Rgb = { r: 11, g: 13, b: 17 }; // #0b0d11

  // Light mode: mix primary with white for light backgrounds
  const lightPrimaryLight = rgbToHex(mixRgb(primaryRgb, white, 0.9));
  const lightPrimaryLightActive = rgbToHex(mixRgb(primaryRgb, white, 0.8));

  // Dark mode: mix primary with dark base for dark-appropriate backgrounds
  const darkPrimaryLight = rgbToHex(mixRgb(primaryRgb, darkBase, 0.85));
  const darkPrimaryLightActive = rgbToHex(mixRgb(primaryRgb, darkBase, 0.75));

  const lightSecondary = rgbToHex(mixRgb(primaryRgb, white, 0.93));
  const lightSecondaryHover = rgbToHex(mixRgb(primaryRgb, white, 0.91));
  const lightSecondaryActive = rgbToHex(mixRgb(primaryRgb, white, 0.89));
  const lightSecondaryForeground = rgbToHex(mixRgb(primaryRgb, black, 0.25));

  const darkSecondaryBase = parseHexColor('#161a22');
  const darkSecondaryHoverBase = parseHexColor('#1c202a');
  const darkSecondaryActiveBase = parseHexColor('#222836');

  if (
    !darkSecondaryBase ||
    !darkSecondaryHoverBase ||
    !darkSecondaryActiveBase
  ) {
    return null;
  }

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

  const existing = document.getElementById(ACCENT_OVERRIDES_STYLE_ID);
  existing?.parentElement?.removeChild(existing);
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
    const isValid = /^[0-9a-fA-F]{6}$/.test(raw);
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
