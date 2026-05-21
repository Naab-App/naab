import { useEffect } from 'react';
import {
  PWA_DISPLAY_MODE_MEDIA_QUERY,
  isPwaDisplayMode
} from '@/utils/common/pwa-display-mode';

const PWA_HTML_ATTR = 'data-pwa';

function syncPwaHtmlAttribute(): void {
  const root = document.documentElement;
  if (isPwaDisplayMode()) {
    root.setAttribute(PWA_HTML_ATTR, 'true');
  } else {
    root.removeAttribute(PWA_HTML_ATTR);
  }
}

export function usePwaShellBehavior(): void {
  useEffect(() => {
    syncPwaHtmlAttribute();

    const displayModeMq = window.matchMedia(PWA_DISPLAY_MODE_MEDIA_QUERY);
    const onDisplayModeChange = () => syncPwaHtmlAttribute();
    displayModeMq.addEventListener('change', onDisplayModeChange);

    const onContextMenu = (event: MouseEvent) => {
      if (!isPwaDisplayMode()) return;
      const target = event.target;
      if (
        target instanceof Element &&
        target.closest('[data-slot="context-menu-trigger"]')
      ) {
        return;
      }
      event.preventDefault();
    };

    document.addEventListener('contextmenu', onContextMenu, { capture: true });

    return () => {
      displayModeMq.removeEventListener('change', onDisplayModeChange);
      document.removeEventListener('contextmenu', onContextMenu, {
        capture: true
      });
      document.documentElement.removeAttribute(PWA_HTML_ATTR);
    };
  }, []);
}
