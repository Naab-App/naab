import { OPEN_OVERLAY_FIRST_INPUT_SELECTOR } from '@/constants/common/open-overlay-autofocus';
import { canAutoFocus } from '@/utils/common/can-auto-focus';
import { scheduleSelectEndAfterControlledUpdate } from '@/utils/common/select-end-of-input-value';

export { OPEN_OVERLAY_FIRST_INPUT_SELECTOR } from '@/constants/common/open-overlay-autofocus';

export function getFirstOpenOverlayTextField(
  container: HTMLElement
): HTMLElement | null {
  const candidates = Array.from(
    container.querySelectorAll<HTMLElement>(OPEN_OVERLAY_FIRST_INPUT_SELECTOR)
  );

  for (const candidate of candidates) {
    if (
      candidate.matches('[disabled], [hidden], [aria-hidden="true"]') ||
      candidate.tabIndex < 0
    ) {
      continue;
    }

    return candidate;
  }

  return null;
}

/**
 * Shared open behavior for dialogs, drawers, and popovers: optionally move focus
 * to the first text field and place the caret after existing text. When there is
 * no such field yet (e.g. children not committed), retries after layout. When
 * there is no field after retry, default focus is suppressed so Radix does not
 * move focus to a trailing close control before inputs exist. When
 * `canAutoFocus()` is false (touch-capable / coarse pointer), always prevents
 * default to avoid unwanted keyboard. Drawer / bottom-sheet hosts skip calling
 * this path or prevent default separately.
 */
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

    firstInput.focus({ preventScroll: true });
    scheduleSelectEndAfterControlledUpdate(firstInput);

    return;
  }

  event.preventDefault();

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      const retry = getFirstOpenOverlayTextField(content);

      if (!retry) {
        return;
      }

      retry.focus({ preventScroll: true });
      scheduleSelectEndAfterControlledUpdate(retry);
    });
  });
}
