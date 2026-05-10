import { useEffect } from 'react';

const TEXT_ENTRY_INPUT_TYPES = new Set([
  'date',
  'datetime-local',
  'email',
  'month',
  'number',
  'password',
  'search',
  'tel',
  'text',
  'time',
  'url',
  'week'
]);

function isTextEntryElement(element: HTMLElement): boolean {
  if (
    element instanceof HTMLTextAreaElement ||
    element instanceof HTMLSelectElement
  ) {
    return true;
  }

  if (element instanceof HTMLInputElement) {
    return TEXT_ENTRY_INPUT_TYPES.has(element.type);
  }

  return element.isContentEditable;
}

function shouldResetTouchFocus(element: HTMLElement): boolean {
  if (element.hasAttribute('data-preserve-touch-focus')) {
    return false;
  }

  if (isTextEntryElement(element)) {
    return false;
  }

  return element.matches(
    [
      'button',
      'a[href]',
      'summary',
      '[role="button"]',
      '[role="link"]',
      '[role="menuitem"]',
      '[role="option"]',
      '[role="radio"]',
      '[role="checkbox"]',
      '[role="switch"]',
      '[role="tab"]',
      '[tabindex]:not([tabindex="-1"])'
    ].join(', ')
  );
}

function scheduleTouchBlur(target: EventTarget | null) {
  if (!(target instanceof Element)) {
    return;
  }

  window.setTimeout(() => {
    const activeElement = document.activeElement;
    if (!(activeElement instanceof HTMLElement)) {
      return;
    }

    if (!shouldResetTouchFocus(activeElement)) {
      return;
    }

    if (
      activeElement !== target &&
      !activeElement.contains(target) &&
      !target.contains(activeElement)
    ) {
      return;
    }

    activeElement.blur();
  }, 0);
}

export function useTouchFocusReset() {
  useEffect(() => {
    const handlePointerUp = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') {
        return;
      }

      scheduleTouchBlur(event.target);
    };

    const handleTouchEnd = (event: TouchEvent) => {
      scheduleTouchBlur(event.target);
    };

    document.addEventListener('pointerup', handlePointerUp, true);
    document.addEventListener('touchend', handleTouchEnd, true);

    return () => {
      document.removeEventListener('pointerup', handlePointerUp, true);
      document.removeEventListener('touchend', handleTouchEnd, true);
    };
  }, []);
}
