import { OPEN_MODAL_OVERLAY_SELECTOR } from '@/constants/common/open-modal-overlay';

export function releaseOrphanedBodyPointerEvents(): void {
  if (typeof document === 'undefined') {
    return;
  }

  const hasOpenOverlay = !!document.querySelector(OPEN_MODAL_OVERLAY_SELECTOR);

  if (!hasOpenOverlay && document.body.style.pointerEvents === 'none') {
    document.body.style.pointerEvents = '';
  }
}
