import { hasTouchScreenCapability } from '@/utils/common/touch-screen';

type AutoFocusTargetOptions = FocusOptions & {
  selection?: 'all';
};

export function canAutoFocus(): boolean {
  return typeof window === 'undefined' || !hasTouchScreenCapability();
}

export function resolveAutoFocus(autoFocus: boolean): boolean {
  return autoFocus && canAutoFocus();
}

export function focusAutoFocusTarget(
  element: HTMLElement | null | undefined,
  options: AutoFocusTargetOptions = {}
): boolean {
  if (!element || !canAutoFocus()) {
    return false;
  }

  const { selection, ...focusOptions } = options;
  try {
    element.focus(focusOptions);
  } catch {
    return false;
  }

  if (
    selection === 'all' &&
    (element instanceof HTMLInputElement ||
      element instanceof HTMLTextAreaElement)
  ) {
    try {
      element.select();
    } catch {
      void 0;
    }
  }

  return true;
}
