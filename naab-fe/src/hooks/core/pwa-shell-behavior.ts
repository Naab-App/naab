import { useEffect } from 'react';
import { isPwaDisplayMode } from '@/utils/common/pwa-display-mode';

const PWA_HTML_ATTR = 'data-pwa';

const DISPLAY_MODE_QUERIES = [
  '(display-mode: standalone)',
  '(display-mode: fullscreen)',
  '(display-mode: minimal-ui)',
  '(display-mode: window-controls-overlay)'
] as const;

function syncPwaHtmlAttribute(): void {
  if (isPwaDisplayMode()) {
    document.documentElement.setAttribute(PWA_HTML_ATTR, 'true');
  } else {
    document.documentElement.removeAttribute(PWA_HTML_ATTR);
  }
}

export function usePwaShellBehavior(): void {
  useEffect(() => {
    syncPwaHtmlAttribute();

    const unsubscribers = DISPLAY_MODE_QUERIES.map((query) => {
      const mq = window.matchMedia(query);
      const onChange = () => {
        syncPwaHtmlAttribute();
      };
      mq.addEventListener('change', onChange);

      return () => {
        mq.removeEventListener('change', onChange);
      };
    });

    const onContextMenu = (event: MouseEvent) => {
      if (!isPwaDisplayMode()) {
        return;
      }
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
      unsubscribers.forEach((unsub) => {
        unsub();
      });
      document.removeEventListener('contextmenu', onContextMenu, {
        capture: true
      });
      document.documentElement.removeAttribute(PWA_HTML_ATTR);
    };
  }, []);
}
