import { Font } from '@react-pdf/renderer';

const TAJAWAL_FONTS = [
  { src: '/fonts/Tajawal-Regular.woff', fontWeight: 400 },
  { src: '/fonts/Tajawal-Medium.woff', fontWeight: 500 },
  { src: '/fonts/Tajawal-Bold.woff', fontWeight: 700 }
] as const;

let tajawalFontsRegistered = false;

export function registerTajawalFonts() {
  if (tajawalFontsRegistered) return;

  Font.register({ family: 'Tajawal', fonts: [...TAJAWAL_FONTS] });
  tajawalFontsRegistered = true;
}

export function truncatePdfText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;

  return `${text.slice(0, maxLength).trimEnd()}...`;
}
