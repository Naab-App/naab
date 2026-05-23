import { useEffect } from 'react';
import {
  PWA_DISPLAY_MODE_MEDIA_QUERY,
  isPwaDisplayMode
} from '@/utils/common/pwa-display-mode';

function syncPwaHtmlAttribute(): void {
  const root = document.documentElement;
  if (isPwaDisplayMode()) {
    root.setAttribute('data-pwa', 'true');
  } else {
    root.removeAttribute('data-pwa');
  }
}

export function usePwaShellBehavior(): void {
  useEffect(() => {
    syncPwaHtmlAttribute();

    const displayModeMq = window.matchMedia(PWA_DISPLAY_MODE_MEDIA_QUERY);
    displayModeMq.addEventListener('change', syncPwaHtmlAttribute);

    const onContextMenu = (event: MouseEvent) => {
      if (!document.documentElement.hasAttribute('data-pwa')) return;
      const target = event.target;
      if (
        target instanceof Element &&
        target.closest('[data-slot="context-menu-trigger"]')
      ) {
        return;
      }
      event.preventDefault();
    };

    document.addEventListener('contextmenu', onContextMenu, true);

    return () => {
      displayModeMq.removeEventListener('change', syncPwaHtmlAttribute);
      document.removeEventListener('contextmenu', onContextMenu, true);
      document.documentElement.removeAttribute('data-pwa');
    };
  }, []);
}
