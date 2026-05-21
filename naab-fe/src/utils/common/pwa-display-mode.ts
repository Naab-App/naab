const PWA_DISPLAY_MODE_QUERIES = [
  '(display-mode: standalone)',
  '(display-mode: fullscreen)',
  '(display-mode: minimal-ui)',
  '(display-mode: window-controls-overlay)'
] as const;

export const PWA_DISPLAY_MODE_MEDIA_QUERY = PWA_DISPLAY_MODE_QUERIES.join(', ');

export function isPwaDisplayMode(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  const nav = window.navigator as Navigator & { standalone?: boolean };

  return (
    nav.standalone === true ||
    window.matchMedia(PWA_DISPLAY_MODE_MEDIA_QUERY).matches
  );
}
