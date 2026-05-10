import { Font } from '@react-pdf/renderer';

let areTajawalFontsRegistered = false;

export function registerTajawalFonts() {
  if (areTajawalFontsRegistered) return;

  Font.register({
    family: 'Tajawal',
    fonts: [
      {
        src: '/fonts/Tajawal-Regular.woff',
        fontWeight: 400
      },
      {
        src: '/fonts/Tajawal-Medium.woff',
        fontWeight: 500
      },
      {
        src: '/fonts/Tajawal-Bold.woff',
        fontWeight: 700
      }
    ]
  });
  areTajawalFontsRegistered = true;
}

export function truncatePdfText(text: string, maxLength: number): string {
  return text.length <= maxLength
    ? text
    : `${text.slice(0, maxLength).trimEnd()}...`;
}
