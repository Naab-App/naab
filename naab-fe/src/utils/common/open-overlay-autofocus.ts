import { OPEN_OVERLAY_FIRST_INPUT_SELECTOR } from '@/constants/common/open-overlay-autofocus';
import {
  canAutoFocus,
  focusAutoFocusTarget
} from '@/utils/common/can-auto-focus';
import { scheduleSelectEndAfterControlledUpdate } from '@/utils/common/select-end-of-input-value';

export function getFirstOpenOverlayTextField(
  container: HTMLElement
): HTMLElement | null {
  for (const candidate of container.querySelectorAll<HTMLElement>(
    OPEN_OVERLAY_FIRST_INPUT_SELECTOR
  )) {
    if (candidate.matches('[disabled], [hidden], [data-no-focus]')) {
      continue;
    }
    if (
      candidate.matches('[contenteditable="true"]') ||
      candidate.tabIndex >= 0
    ) {
      return candidate;
    }
  }

  return null;
}

function focusTextField(element: HTMLElement): void {
  if (focusAutoFocusTarget(element, { preventScroll: true })) {
    scheduleSelectEndAfterControlledUpdate(element);
  }
}

function shouldSkipFocusRetry(
  container: HTMLElement,
  element: HTMLElement
): boolean {
  const activeElement = element.ownerDocument.activeElement;
  if (activeElement === element) {
    return true;
  }

  return (
    activeElement !== null &&
    activeElement !== container &&
    activeElement !== element &&
    container.contains(activeElement)
  );
}

function scheduleFocusRetry(container: HTMLElement): void {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      const retry = getFirstOpenOverlayTextField(container);
      if (!retry || shouldSkipFocusRetry(container, retry)) {
        return;
      }

      focusTextField(retry);
    });
  });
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

  event.preventDefault();

  const firstInput = getFirstOpenOverlayTextField(content);
  if (firstInput) {
    focusTextField(firstInput);
  }
  scheduleFocusRetry(content);
}
