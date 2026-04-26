const LTR_STRONG_CHAR_REGEX = /[A-Za-z0-9]/;
const RTL_STRONG_CHAR_REGEX =
  /[\u0590-\u05FF\u0600-\u06FF\u0750-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

export function computeTextDirection(text: string): 'ltr' | 'rtl' | null {
  return !text
    ? null
    : RTL_STRONG_CHAR_REGEX.test(text)
      ? 'rtl'
      : LTR_STRONG_CHAR_REGEX.test(text)
        ? 'ltr'
        : null;
}
