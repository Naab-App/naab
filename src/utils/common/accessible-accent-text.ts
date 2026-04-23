import type { Rgb } from '@/@types/common/utils/accessible-accent-text';
export type { Rgb } from '@/@types/common/utils/accessible-accent-text';

export {
  DARK_BACKGROUND_BASE_RGB,
  LIGHT_BACKGROUND_BASE_RGB
} from '@/constants/common/accessible-accent-text';

const BLACK: Rgb = { r: 0, g: 0, b: 0 };
const WHITE: Rgb = { r: 255, g: 255, b: 255 };

function clampByte(n: number): number {
  return Math.min(255, Math.max(0, Math.round(n)));
}

function srgbChannelToLinear(channel255: number): number {
  const c = channel255 / 255;

  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(rgb: Rgb): number {
  const r = srgbChannelToLinear(rgb.r);
  const g = srgbChannelToLinear(rgb.g);
  const b = srgbChannelToLinear(rgb.b);

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(fg: Rgb, bg: Rgb): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);

  return (lighter + 0.05) / (darker + 0.05);
}

export function mixSrgb(a: Rgb, b: Rgb, t: number): Rgb {
  const u = Math.min(1, Math.max(0, t));

  return {
    r: clampByte(a.r + (b.r - a.r) * u),
    g: clampByte(a.g + (b.g - a.g) * u),
    b: clampByte(a.b + (b.b - a.b) * u)
  };
}

export function parseHexColor(input: string): Rgb | null {
  const s = input.trim();
  const hex = s.startsWith('#') ? s.slice(1) : s;
  if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(hex)) {
    return null;
  }

  const full =
    hex.length === 3
      ? hex
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : hex;
  const n = Number.parseInt(full, 16);

  return {
    r: (n >> 16) & 255,
    g: (n >> 8) & 255,
    b: n & 255
  };
}

function rgbToHex(rgb: Rgb): string {
  const h = (x: number) => clampByte(x).toString(16).padStart(2, '0');

  return `#${h(rgb.r)}${h(rgb.g)}${h(rgb.b)}`;
}

function tintedSurfaceRgb(
  surface: Rgb,
  accent: Rgb,
  tintFraction: number
): Rgb {
  return mixSrgb(surface, accent, tintFraction);
}

export function accessibleAccentTextColor(
  accentCssColor: string,
  surfaceRgb: Rgb,
  tintFraction: number,
  minContrastRatio = 4.5
): string {
  const accent = parseHexColor(accentCssColor);
  if (!accent) {
    return relativeLuminance(surfaceRgb) > 0.179 ? '#0a0a0a' : '#fafafa';
  }

  const bg = tintedSurfaceRgb(surfaceRgb, accent, tintFraction);
  const bgLum = relativeLuminance(bg);
  const toward: Rgb = bgLum > 0.179 ? BLACK : WHITE;

  for (let step = 0; step <= 100; step += 1) {
    const t = step / 100;
    const fg = mixSrgb(accent, toward, t);
    if (contrastRatio(fg, bg) >= minContrastRatio) {
      return rgbToHex(fg);
    }
  }

  return toward === BLACK ? '#000000' : '#ffffff';
}
