const RTL_CHAR_RANGES = [
  /[\u0600-\u06FF]/,
  /[\u0750-\u077F]/,
  /[\u08A0-\u08FF]/,
  /[\uFB50-\uFDFF]/,
  /[\uFE70-\uFEFF]/,
  /[\u0590-\u05FF]/,
  /[\uFB1D-\uFB4F]/
];

const RTL_COMBINED_REGEX = new RegExp(
  RTL_CHAR_RANGES.map((r) => r.source).join('|')
);

const LTR_STRONG_CHAR_REGEX = /[A-Za-z0-9]/;

function hasRtlStrongChars(text: string) {
  return RTL_COMBINED_REGEX.test(text);
}

function isLtrOnlyText(text: string | null | undefined): boolean {
  if (!text) return true;

  return !hasRtlStrongChars(text);
}

export function getTextDirection(
  text: string | null | undefined
): 'ltr' | 'rtl' {
  return isLtrOnlyText(text) ? 'ltr' : 'rtl';
}

export function computeTextDirection(text: string): 'ltr' | 'rtl' | null {
  if (!text) return null;
  if (hasRtlStrongChars(text)) return 'rtl';
  if (LTR_STRONG_CHAR_REGEX.test(text)) return 'ltr';

  return null;
}
