export const PWA_DISPLAY_MODE_MEDIA_QUERY =
  '(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui), (display-mode: window-controls-overlay)';

const PWA_HTML_ATTR = 'data-pwa';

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

export function syncPwaDocumentAttribute(): void {
  if (typeof document === 'undefined') {
    return;
  }

  document.documentElement.toggleAttribute(PWA_HTML_ATTR, isPwaDisplayMode());
}
