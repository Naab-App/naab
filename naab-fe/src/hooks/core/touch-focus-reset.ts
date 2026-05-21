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

const INTERACTIVE_SELECTOR = [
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
].join(', ');

function scheduleTouchBlur(target: EventTarget | null) {
  if (!(target instanceof Element)) return;

  window.setTimeout(() => {
    const active = document.activeElement;
    if (!(active instanceof HTMLElement)) return;
    if (
      active.hasAttribute('data-preserve-touch-focus') ||
      active instanceof HTMLTextAreaElement ||
      active instanceof HTMLSelectElement ||
      (active instanceof HTMLInputElement &&
        TEXT_ENTRY_INPUT_TYPES.has(active.type)) ||
      active.isContentEditable ||
      !active.matches(INTERACTIVE_SELECTOR)
    ) {
      return;
    }
    if (
      active !== target &&
      !active.contains(target) &&
      !target.contains(active)
    ) {
      return;
    }
    active.blur();
  }, 0);
}

export function useTouchFocusReset() {
  useEffect(() => {
    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') scheduleTouchBlur(event.target);
    };
    const onTouchEnd = (event: TouchEvent) => scheduleTouchBlur(event.target);

    document.addEventListener('pointerup', onPointerUp, true);
    document.addEventListener('touchend', onTouchEnd, true);

    return () => {
      document.removeEventListener('pointerup', onPointerUp, true);
      document.removeEventListener('touchend', onTouchEnd, true);
    };
  }, []);
}
