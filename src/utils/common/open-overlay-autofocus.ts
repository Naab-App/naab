import { OPEN_OVERLAY_FIRST_INPUT_SELECTOR } from '@/constants/common/open-overlay-autofocus';
import { canAutoFocus } from '@/utils/common/can-auto-focus';
import { scheduleSelectEndAfterControlledUpdate } from '@/utils/common/select-end-of-input-value';

export { OPEN_OVERLAY_FIRST_INPUT_SELECTOR } from '@/constants/common/open-overlay-autofocus';

export function getFirstOpenOverlayTextField(
  container: HTMLElement
): HTMLElement | null {
  return (
    Array.from(
      container.querySelectorAll<HTMLElement>(OPEN_OVERLAY_FIRST_INPUT_SELECTOR)
    ).find((candidate) => {
      if (candidate.matches('[disabled], [hidden], [data-no-focus]')) {
        return false;
      }
      if (candidate.matches('[contenteditable="true"]')) {
        return true;
      }
      return candidate.tabIndex >= 0;
    }) ?? null
  );
}

function focusTextField(element: HTMLElement): void {
  element.focus({ preventScroll: true });
  scheduleSelectEndAfterControlledUpdate(element);
}

export function handleOpenOverlayAutoFocus(
  event: Event,
  userOnOpenAutoFocus?: (event: Event) => void
): void {
  userOnOpenAutoFocus?.(event);

  if (event.defaultPrevented) {
    return;
  }

  const content = event.currentTarget as HTMLElement | null;
  if (!content) {
    return;
  }

  if (!canAutoFocus()) {
    event.preventDefault();

    return;
  }

  const firstInput = getFirstOpenOverlayTextField(content);

  if (firstInput) {
    event.preventDefault();
    focusTextField(firstInput);

    return;
  }

  event.preventDefault();

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      const retry = getFirstOpenOverlayTextField(content);

      if (!retry) {
        return;
      }

      focusTextField(retry);
    });
  });
}
