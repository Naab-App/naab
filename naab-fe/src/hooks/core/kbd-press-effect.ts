import { useEffect } from 'react';

const KBD_SELECTOR = '[data-slot="kbd"][data-key-id]';
const PRESSED_ATTR = 'data-pressed';
const isMac =
  typeof navigator !== 'undefined' && /Mac/i.test(navigator.userAgent);

function keyboardEventToKeyIds(event: KeyboardEvent): string[] {
  switch (event.key) {
    case 'Control':
      return isMac ? ['ctrl'] : ['ctrl', 'mod'];
    case 'Meta':
      return isMac ? ['meta', 'mod'] : ['meta'];
    case 'Alt':
      return ['alt'];
    case 'Shift':
      return ['shift'];
    default:
      return event.key ? [event.key.toLowerCase()] : [];
  }
}

function syncKbdPressedState(pressedKeyIds: Set<string>) {
  document.querySelectorAll<HTMLElement>(KBD_SELECTOR).forEach((element) => {
    const keyId = element.getAttribute('data-key-id');
    if (!keyId) return;
    if (pressedKeyIds.has(keyId)) element.setAttribute(PRESSED_ATTR, 'true');
    else element.removeAttribute(PRESSED_ATTR);
  });
}

function updatePressedKeys(
  pressedKeyIds: Set<string>,
  keyIds: string[],
  pressed: boolean
) {
  for (const keyId of keyIds) {
    if (pressed) pressedKeyIds.add(keyId);
    else pressedKeyIds.delete(keyId);
  }
  syncKbdPressedState(pressedKeyIds);
}

function nodeContainsKbd(node: Node): boolean {
  return (
    node instanceof Element &&
    (node.matches(KBD_SELECTOR) || node.querySelector(KBD_SELECTOR) !== null)
  );
}

function mutationsTouchKbd(mutations: MutationRecord[]): boolean {
  return mutations.some((mutation) => {
    if (mutation.type === 'attributes') return nodeContainsKbd(mutation.target);
    for (const node of mutation.addedNodes) {
      if (nodeContainsKbd(node)) return true;
    }
    for (const node of mutation.removedNodes) {
      if (nodeContainsKbd(node)) return true;
    }

    return false;
  });
}

export function useKbdPressEffect() {
  useEffect(() => {
    const pressedKeyIds = new Set<string>();
    let syncFrameId: number | null = null;

    const scheduleSync = () => {
      if (syncFrameId !== null) return;
      syncFrameId = requestAnimationFrame(() => {
        syncFrameId = null;
        syncKbdPressedState(pressedKeyIds);
      });
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      const keyIds = keyboardEventToKeyIds(event);
      if (keyIds.length > 0) updatePressedKeys(pressedKeyIds, keyIds, true);
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      const keyIds = keyboardEventToKeyIds(event);
      if (keyIds.length > 0) updatePressedKeys(pressedKeyIds, keyIds, false);
    };

    const clearPressed = () => {
      pressedKeyIds.clear();
      syncKbdPressedState(pressedKeyIds);
    };

    syncKbdPressedState(pressedKeyIds);

    const observer = new MutationObserver((mutations) => {
      if (mutationsTouchKbd(mutations)) scheduleSync();
    });
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ['data-key-id', 'data-slot'],
      childList: true,
      subtree: true
    });

    const capture = { capture: true } as const;
    document.addEventListener('keydown', handleKeyDown, capture);
    document.addEventListener('keyup', handleKeyUp, capture);
    window.addEventListener('blur', clearPressed);

    return () => {
      if (syncFrameId !== null) cancelAnimationFrame(syncFrameId);
      observer.disconnect();
      document.removeEventListener('keydown', handleKeyDown, capture);
      document.removeEventListener('keyup', handleKeyUp, capture);
      window.removeEventListener('blur', clearPressed);
    };
  }, []);
}
