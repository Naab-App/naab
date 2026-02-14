const LTR_STRONG_CHAR_REGEX = /[A-Za-z]/;

export function computeTextDirection(text: string): 'ltr' | 'rtl' {
  if (!text) {
    return 'rtl';
  }

  return LTR_STRONG_CHAR_REGEX.test(text) ? 'ltr' : 'rtl';
}
