import { useEffect } from 'react';

const KBD_SELECTOR = '[data-slot="kbd"][data-key-id]';
const PRESSED_ATTR = 'data-pressed';

function getIsMac(): boolean {
  if (typeof navigator === 'undefined') return false;

  return (
    navigator.platform?.toUpperCase().includes('MAC') ||
    navigator.userAgent?.toUpperCase().includes('MAC') ||
    false
  );
}

function eventKeyToKeyIds(event: KeyboardEvent): string[] {
  const key = event.key;
  if (!key) return [];
  const ids: string[] = [];

  switch (key) {
    case 'Control':
      ids.push('ctrl');
      if (!getIsMac()) ids.push('mod');
      break;
    case 'Meta':
      ids.push('meta');
      if (getIsMac()) ids.push('mod');
      break;
    case 'Alt':
      ids.push('alt');
      break;
    case 'Shift':
      ids.push('shift');
      break;
    default: {
      const normalized = key.toLowerCase();
      ids.push(normalized);
    }
  }

  return ids;
}

function setPressed(keyIds: string[], pressed: boolean) {
  const elements = document.querySelectorAll<HTMLElement>(KBD_SELECTOR);

  for (const element of elements) {
    const elementKeyId = element.getAttribute('data-key-id');
    if (!elementKeyId) continue;

    if (keyIds.includes(elementKeyId)) {
      if (pressed) {
        element.setAttribute(PRESSED_ATTR, 'true');
      } else {
        element.removeAttribute(PRESSED_ATTR);
      }
    }
  }
}

export function useKbdPressEffect() {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      const keyIds = eventKeyToKeyIds(event);
      setPressed(keyIds, true);
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      const keyIds = eventKeyToKeyIds(event);
      setPressed(keyIds, false);
    };

    const handleBlur = () => {
      const pressed = document.querySelectorAll<HTMLElement>(
        `${KBD_SELECTOR}[${PRESSED_ATTR}]`
      );

      for (const element of pressed) {
        element.removeAttribute(PRESSED_ATTR);
      }
    };

    document.addEventListener('keydown', handleKeyDown, { capture: true });
    document.addEventListener('keyup', handleKeyUp, { capture: true });
    window.addEventListener('blur', handleBlur);

    return () => {
      document.removeEventListener('keydown', handleKeyDown, { capture: true });
      document.removeEventListener('keyup', handleKeyUp, { capture: true });
      window.removeEventListener('blur', handleBlur);
    };
  }, []);
}
