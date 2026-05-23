import type { AppearanceFormSchema } from '@/schemas/pages/_app/settings/appearance';
import type { SidebarPreference } from '@/stores/user-preferences';

const NON_TEXT_INPUT_TYPES = new Set([
  'checkbox',
  'radio',
  'button',
  'submit',
  'reset',
  'file'
]);

export const APPEARANCE_ENTER_SAVE_DOM_BLOCKERS = [
  '[data-dms-dialog-open="true"]',
  '[data-slot="steps-dialog-content"]',
  '[data-vaul-drawer][data-state="open"]',
  'dialog[open]',
  '[data-dms-command-palette-root="true"]'
].join(', ');

export type AppearanceFormSyncKey = keyof Pick<
  AppearanceFormSchema,
  | 'hideNumbers'
  | 'hideToothNumbers'
  | 'openCommandPaletteOnType'
  | 'showQueryDevtools'
  | 'calendarZoom'
  | 'useVisits'
  | 'alwaysShowNumpad'
>;

export type AppearanceFormOnlyKey = keyof Pick<
  AppearanceFormSchema,
  'queryPersistenceDisabled' | 'unsavedChangesBehaviour'
>;

export function resolveSidebarLastOpenForPreference(
  sidebar: SidebarPreference,
  rememberedOpen: boolean
): boolean {
  switch (sidebar) {
    case 'open':
      return true;
    case 'closed':
      return false;
    case 'remember':
    default:
      return rememberedOpen;
  }
}

export function buildSidebarAppearancePatch(
  sidebar: SidebarPreference,
  rememberedOpen: boolean
) {
  return {
    sidebar,
    sidebarLastOpen: resolveSidebarLastOpenForPreference(sidebar, rememberedOpen)
  };
}

export function getKeyboardEventTarget(
  event: KeyboardEvent
): HTMLElement | null {
  if (event.target instanceof HTMLElement) {
    return event.target;
  }

  return document.activeElement instanceof HTMLElement
    ? document.activeElement
    : null;
}

export function isTextLikeElement(element: HTMLElement | null) {
  if (!element) {
    return false;
  }

  if (element.tagName === 'TEXTAREA') {
    return true;
  }

  if (element.tagName === 'INPUT') {
    return !NON_TEXT_INPUT_TYPES.has((element as HTMLInputElement).type);
  }

  return !!(
    element.isContentEditable ||
    element.closest?.('[contenteditable="true"], [role="textbox"]')
  );
}

export function isSubmitTriggerElement(element: HTMLElement | null) {
  return element instanceof HTMLButtonElement && element.type === 'submit';
}

export function isOverlaySelectionElement(element: HTMLElement | null) {
  if (!element) {
    return false;
  }

  return !!element.closest?.(
    [
      '[role="option"]',
      '[role="listbox"]',
      '[data-slot="select-content"]',
      '[data-slot="select-item"]',
      '[data-slot="popover-content"]'
    ].join(', ')
  );
}

function isElementVisiblyLaidOut(element: HTMLElement) {
  return element.getClientRects().length > 0;
}

function hasVisibleAppearanceEnterSaveDomBlocker() {
  if (typeof document === 'undefined') {
    return false;
  }

  const elements = document.querySelectorAll<HTMLElement>(
    APPEARANCE_ENTER_SAVE_DOM_BLOCKERS
  );

  for (const element of elements) {
    if (isElementVisiblyLaidOut(element)) {
      return true;
    }
  }

  return false;
}

export function shouldDeferAppearanceEnterSave(target: HTMLElement | null) {
  if (hasVisibleAppearanceEnterSaveDomBlocker()) {
    return true;
  }

  if (typeof document === 'undefined') {
    return false;
  }

  const root =
    target ??
    (document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null);

  return !!root?.closest(APPEARANCE_ENTER_SAVE_DOM_BLOCKERS);
}
