import type { Rgb } from '@/@types/common/utils/accessible-accent-text';

export { LIGHT_BACKGROUND_BASE_RGB } from '@/constants/common/accessible-accent-text';

const BLACK: Rgb = { r: 0, g: 0, b: 0 };
const WHITE: Rgb = { r: 255, g: 255, b: 255 };
const LIGHT_LUMINANCE = 0.179;

function clampByte(n: number): number {
  return Math.min(255, Math.max(0, Math.round(n)));
}

function relativeLuminance({ r, g, b }: Rgb): number {
  const linear = (c: number) => {
    c /= 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };

  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

export function contrastRatio(fg: Rgb, bg: Rgb): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);

  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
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
  const raw = input.trim().replace(/^#/, '');
  const hex = raw.length === 3 ? raw.replace(/./g, '$&$&') : raw;
  if (!/^[0-9a-fA-F]{6}$/.test(hex)) {
    return null;
  }

  const n = Number.parseInt(hex, 16);

  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function rgbToHex(rgb: Rgb): string {
  const n =
    (clampByte(rgb.r) << 16) | (clampByte(rgb.g) << 8) | clampByte(rgb.b);

  return `#${n.toString(16).padStart(6, '0')}`;
}

export function accessibleAccentTextColor(
  accentCssColor: string,
  surfaceRgb: Rgb,
  tintFraction: number,
  minContrastRatio = 4.5
): string {
  const accent = parseHexColor(accentCssColor);
  if (!accent) {
    return relativeLuminance(surfaceRgb) > LIGHT_LUMINANCE
      ? '#0a0a0a'
      : '#fafafa';
  }

  const bg = mixSrgb(surfaceRgb, accent, tintFraction);
  const toward = relativeLuminance(bg) > LIGHT_LUMINANCE ? BLACK : WHITE;

  for (let step = 0; step <= 100; step += 1) {
    const fg = mixSrgb(accent, toward, step / 100);
    if (contrastRatio(fg, bg) >= minContrastRatio) {
      return rgbToHex(fg);
    }
  }

  return rgbToHex(toward);
}
