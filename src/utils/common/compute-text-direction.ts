export const computeTextDirection = (text: string) => {
  if (!text || text.length === 0) {
    return 'rtl';
  }
  const LTR_STRONG_CHAR_REGEX = /[A-Za-z]/;
  if (LTR_STRONG_CHAR_REGEX.test(text)) {
    return 'ltr';
  }
  return 'rtl';
};
