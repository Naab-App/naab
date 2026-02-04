const RTL_CHAR_RANGES = [
  /[\u0600-\u06FF]/, // Arabic
  /[\u0750-\u077F]/, // Arabic Supplement
  /[\u08A0-\u08FF]/, // Arabic Extended-A
  /[\uFB50-\uFDFF]/, // Arabic Presentation Forms-A
  /[\uFE70-\uFEFF]/, // Arabic Presentation Forms-B
  /[\u0590-\u05FF]/, // Hebrew
  /[\uFB1D-\uFB4F]/ // Hebrew Presentation Forms
];

const RTL_COMBINED_REGEX = new RegExp(
  RTL_CHAR_RANGES.map((r) => r.source).join('|')
);

export function isLtrOnlyText(text: string | null | undefined): boolean {
  if (!text) return true;
  return !RTL_COMBINED_REGEX.test(text);
}

export function getTextDirection(
  text: string | null | undefined
): 'ltr' | 'rtl' {
  return isLtrOnlyText(text) ? 'ltr' : 'rtl';
}

export function getTruncateDirection(
  text: string | null | undefined,
  documentDir: 'ltr' | 'rtl'
): 'ltr' | 'rtl' | undefined {
  if (documentDir === 'ltr') return undefined;
  return isLtrOnlyText(text) ? 'ltr' : undefined;
}
