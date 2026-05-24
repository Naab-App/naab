import { useEffect } from 'react';
import { isMac } from '@/utils/common/is-mac';

const KBD_SELECTOR = '[data-slot="kbd"][data-key-id]';
const PRESSED_ATTR = 'data-pressed';

interface PressState {
  pressedKeyIds: Set<string>;
}

function eventKeyToKeyIds(event: KeyboardEvent): string[] {
  const key = event.key;
  if (!key) return [];

  switch (key) {
    case 'Control':
      return isMac ? ['ctrl'] : ['ctrl', 'mod'];
    case 'Meta':
      return isMac ? ['meta', 'mod'] : ['meta'];
    case 'Alt':
      return ['alt'];
    case 'Shift':
      return ['shift'];
    case ' ':
      return ['space'];
    default:
      return [key.toLowerCase()];
  }
}

function syncPressedAttr(keyId: string, pressed: boolean) {
  document
    .querySelectorAll<HTMLElement>(
      `[data-slot="kbd"][data-key-id="${CSS.escape(keyId)}"]`
    )
    .forEach((el) => {
      if (pressed) el.setAttribute(PRESSED_ATTR, 'true');
      else el.removeAttribute(PRESSED_ATTR);
    });
}

function setKeysPressed(
  state: PressState,
  keyIds: string[],
  pressed: boolean
) {
  for (const keyId of keyIds) {
    if (pressed) state.pressedKeyIds.add(keyId);
    else state.pressedKeyIds.delete(keyId);
    syncPressedAttr(keyId, pressed);
  }
}

function syncAllPressed(state: PressState) {
  if (state.pressedKeyIds.size === 0) return;

  document.querySelectorAll<HTMLElement>(KBD_SELECTOR).forEach((el) => {
    const keyId = el.getAttribute('data-key-id');
    if (!keyId) return;
    if (state.pressedKeyIds.has(keyId))
      el.setAttribute(PRESSED_ATTR, 'true');
    else el.removeAttribute(PRESSED_ATTR);
  });
}

function hasKbd(node: Node) {
  return (
    node instanceof HTMLElement &&
    (node.matches(KBD_SELECTOR) || node.querySelector(KBD_SELECTOR) !== null)
  );
}

function shouldSync(mutations: MutationRecord[]) {
  return mutations.some((m) => {
    if (m.type === 'attributes' && hasKbd(m.target)) return true;
    for (const node of m.addedNodes) if (hasKbd(node)) return true;
    for (const node of m.removedNodes) if (hasKbd(node)) return true;

    return false;
  });
}

export function useKbdPressEffect() {
  useEffect(() => {
    const state: PressState = { pressedKeyIds: new Set() };
    let syncFrameId: number | null = null;

    const scheduleSync = () => {
      if (syncFrameId !== null || state.pressedKeyIds.size === 0) return;
      syncFrameId = requestAnimationFrame(() => {
        syncFrameId = null;
        syncAllPressed(state);
      });
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      const keyIds = eventKeyToKeyIds(event);
      if (keyIds.length) setKeysPressed(state, keyIds, true);
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      const keyIds = eventKeyToKeyIds(event);
      if (keyIds.length) setKeysPressed(state, keyIds, false);
    };

    const clearPressed = () => {
      if (state.pressedKeyIds.size === 0) return;
      state.pressedKeyIds.clear();
      document.querySelectorAll<HTMLElement>(KBD_SELECTOR).forEach((el) => {
        el.removeAttribute(PRESSED_ATTR);
      });
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') clearPressed();
    };

    const observer = new MutationObserver((mutations) => {
      if (shouldSync(mutations)) scheduleSync();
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
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (syncFrameId !== null) cancelAnimationFrame(syncFrameId);
      observer.disconnect();
      document.removeEventListener('keydown', handleKeyDown, capture);
      document.removeEventListener('keyup', handleKeyUp, capture);
      window.removeEventListener('blur', clearPressed);
      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange
      );
    };
  }, []);
}
