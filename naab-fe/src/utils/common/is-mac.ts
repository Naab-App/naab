export const isMac =
  typeof navigator !== 'undefined' &&
  (navigator.platform?.toUpperCase().includes('MAC') ||
    navigator.userAgent?.toUpperCase().includes('MAC'));
