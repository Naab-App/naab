import { useEffect } from 'react';
import { PWA_NATIVE_CONTEXT_MENU_ALLOW_SELECTOR } from '@/constants/common/pwa';
import {
  PWA_DISPLAY_MODE_MEDIA_QUERY,
  isPwaDisplayMode,
  syncPwaDocumentAttribute
} from '@/utils/common/pwa-display-mode';

function bindPwaNativeContextMenuGuard(): () => void {
  if (!isPwaDisplayMode()) {
    return () => undefined;
  }

  const onContextMenu = (event: MouseEvent) => {
    const target = event.target;
    if (
      target instanceof Element &&
      target.closest(PWA_NATIVE_CONTEXT_MENU_ALLOW_SELECTOR)
    ) {
      return;
    }
    event.preventDefault();
  };

  document.addEventListener('contextmenu', onContextMenu, true);

  return () => {
    document.removeEventListener('contextmenu', onContextMenu, true);
  };
}

export function usePwaShellBehavior(): void {
  useEffect(() => {
    syncPwaDocumentAttribute();

    let unbindContextMenuGuard = bindPwaNativeContextMenuGuard();

    const displayModeMq = window.matchMedia(PWA_DISPLAY_MODE_MEDIA_QUERY);
    const onDisplayModeChange = () => {
      syncPwaDocumentAttribute();
      unbindContextMenuGuard();
      unbindContextMenuGuard = bindPwaNativeContextMenuGuard();
    };
    displayModeMq.addEventListener('change', onDisplayModeChange);

    return () => {
      displayModeMq.removeEventListener('change', onDisplayModeChange);
      unbindContextMenuGuard();
      syncPwaDocumentAttribute();
    };
  }, []);
}
