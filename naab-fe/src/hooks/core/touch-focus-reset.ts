import { useEffect } from 'react';

const TEXT_INPUT_TYPES = new Set([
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

const FOCUSABLE =
  'button,a[href],summary,[role="button"],[role="link"],[role="menuitem"],[role="option"],[role="radio"],[role="checkbox"],[role="switch"],[role="tab"],[tabindex]:not([tabindex="-1"])';

export function useTouchFocusReset(): void {
  useEffect(() => {
    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') return;
      const target = event.target;
      if (!(target instanceof Element)) return;

      window.setTimeout(() => {
        const active = document.activeElement;
        if (!(active instanceof HTMLElement)) return;
        if (
          active instanceof HTMLTextAreaElement ||
          active instanceof HTMLSelectElement ||
          (active instanceof HTMLInputElement &&
            TEXT_INPUT_TYPES.has(active.type)) ||
          active.isContentEditable ||
          !active.matches(FOCUSABLE)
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
    };

    document.addEventListener('pointerup', onPointerUp, true);

    return () => document.removeEventListener('pointerup', onPointerUp, true);
  }, []);
}
