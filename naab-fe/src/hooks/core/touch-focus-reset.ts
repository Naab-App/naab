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

function shouldBlurTouchFocus(active: HTMLElement, target: Element): boolean {
  if (
    active.hasAttribute('data-preserve-touch-focus') ||
    active instanceof HTMLTextAreaElement ||
    active instanceof HTMLSelectElement ||
    (active instanceof HTMLInputElement &&
      TEXT_ENTRY_INPUT_TYPES.has(active.type)) ||
    active.isContentEditable ||
    !active.matches(INTERACTIVE_SELECTOR)
  ) {
    return false;
  }

  return (
    active === target ||
    active.contains(target) ||
    target.contains(active)
  );
}

export function useTouchFocusReset(): void {
  useEffect(() => {
    let blurTimeoutId: number | undefined;

    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') return;

      const target = event.target;
      if (!(target instanceof Element)) return;

      if (blurTimeoutId !== undefined) {
        window.clearTimeout(blurTimeoutId);
      }

      blurTimeoutId = window.setTimeout(() => {
        blurTimeoutId = undefined;
        const active = document.activeElement;
        if (active instanceof HTMLElement && shouldBlurTouchFocus(active, target)) {
          active.blur();
        }
      }, 0);
    };

    document.addEventListener('pointerup', onPointerUp, true);

    return () => {
      document.removeEventListener('pointerup', onPointerUp, true);
      if (blurTimeoutId !== undefined) {
        window.clearTimeout(blurTimeoutId);
      }
    };
  }, []);
}
