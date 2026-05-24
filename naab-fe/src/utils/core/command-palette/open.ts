import {
  useDialogsStore,
  type CommandPaletteOpenOptions
} from '@/stores/dialogs/store';

const COMMAND_PALETTE_ROOT_SELECTOR = '[data-dms-command-palette-root="true"]';

const COMMAND_PALETTE_BLOCKING_OVERLAY_SELECTOR = [
  '[data-dms-dialog-open="true"]',
  '[data-slot="steps-dialog-content"]',
  '[data-dms-floating-overlay]',
  '[data-slot="popover-content"]',
  '[data-slot="select-content"]',
  '[data-slot="select-content-mobile"]',
  '[data-slot="menu-popup"][data-open]',
  '[data-slot="menu-sub-content"][data-open]',
  '[data-slot="context-menu-content"][data-state="open"]',
  '[data-slot="drawer-content"]',
  COMMAND_PALETTE_ROOT_SELECTOR
].join(',');

function isVisibleBlockingOverlay(element: HTMLElement): boolean {
  if (element.closest(COMMAND_PALETTE_ROOT_SELECTOR)) {
    return false;
  }

  if (element.getClientRects().length === 0) {
    return false;
  }

  const { visibility, pointerEvents } = window.getComputedStyle(element);

  return visibility !== 'hidden' && pointerEvents !== 'none';
}

function hasVisibleBlockingOverlay(): boolean {
  if (typeof document === 'undefined') {
    return false;
  }

  for (const element of document.querySelectorAll<HTMLElement>(
    COMMAND_PALETTE_BLOCKING_OVERLAY_SELECTOR
  )) {
    if (isVisibleBlockingOverlay(element)) {
      return true;
    }
  }

  return false;
}

export function requestOpenCommandPalette(
  options?: CommandPaletteOpenOptions
): boolean {
  const store = useDialogsStore.getState();

  if (
    store.isOpen('commandPalette') ||
    store.hasOpenDialogs() ||
    hasVisibleBlockingOverlay()
  ) {
    return false;
  }

  store.open('commandPalette', options);

  return true;
}

export function requestToggleCommandPalette(): boolean {
  const store = useDialogsStore.getState();

  if (store.isOpen('commandPalette')) {
    store.close('commandPalette');

    return true;
  }

  return requestOpenCommandPalette();
}
