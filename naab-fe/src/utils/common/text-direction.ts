const RTL_STRONG_CHAR_REGEX =
  /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\u0590-\u05FF\uFB1D-\uFB4F]/;

const LTR_STRONG_CHAR_REGEX = /[A-Za-z0-9]/;

export function computeTextDirection(text: string): 'ltr' | 'rtl' | null {
  if (!text) return null;
  if (RTL_STRONG_CHAR_REGEX.test(text)) return 'rtl';
  if (LTR_STRONG_CHAR_REGEX.test(text)) return 'ltr';

  return null;
}

export function getTextDirection(
  text: string | null | undefined
): 'ltr' | 'rtl' {
  return computeTextDirection(text ?? '') ?? 'ltr';
}
