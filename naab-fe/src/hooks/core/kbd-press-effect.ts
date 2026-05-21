import { useEffect } from 'react';

const KBD_SELECTOR = '[data-slot="kbd"][data-key-id]';
const PRESSED_ATTR = 'data-pressed';
const isMac =
  typeof navigator !== 'undefined' &&
  (navigator.platform?.toUpperCase().includes('MAC') ||
    navigator.userAgent?.toUpperCase().includes('MAC'));

interface KbdPressRegistry {
  elementsByKeyId: Map<string, Set<HTMLElement>>;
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
    default:
      return [key.toLowerCase()];
  }
}

function addElement(registry: KbdPressRegistry, element: HTMLElement) {
  const id = element.getAttribute('data-key-id');
  if (!id) return;
  let bucket = registry.elementsByKeyId.get(id);
  if (!bucket) {
    bucket = new Set();
    registry.elementsByKeyId.set(id, bucket);
  }
  bucket.add(element);
  if (registry.pressedKeyIds.has(id))
    element.setAttribute(PRESSED_ATTR, 'true');
  else element.removeAttribute(PRESSED_ATTR);
}

function rebuildRegistry(registry: KbdPressRegistry) {
  registry.elementsByKeyId.clear();
  document
    .querySelectorAll<HTMLElement>(KBD_SELECTOR)
    .forEach((el) => addElement(registry, el));
}

function setPressed(
  registry: KbdPressRegistry,
  keyIds: string[],
  pressed: boolean
) {
  for (const keyId of keyIds) {
    if (pressed) registry.pressedKeyIds.add(keyId);
    else registry.pressedKeyIds.delete(keyId);
    const elements = registry.elementsByKeyId.get(keyId);
    if (!elements) continue;
    for (const el of elements) {
      if (!el.isConnected) elements.delete(el);
      else if (pressed) el.setAttribute(PRESSED_ATTR, 'true');
      else el.removeAttribute(PRESSED_ATTR);
    }
  }
}

const hasKbd = (node: Node) =>
  node instanceof HTMLElement &&
  (node.matches(KBD_SELECTOR) || node.querySelector(KBD_SELECTOR) !== null);

function shouldRebuild(mutations: MutationRecord[]) {
  return mutations.some((m) => {
    if (m.type === 'attributes' && hasKbd(m.target)) return true;
    for (const node of m.addedNodes) if (hasKbd(node)) return true;
    for (const node of m.removedNodes) if (hasKbd(node)) return true;

    return false;
  });
}

export function useKbdPressEffect() {
  useEffect(() => {
    const registry: KbdPressRegistry = {
      elementsByKeyId: new Map(),
      pressedKeyIds: new Set()
    };
    let rebuildFrameId: number | null = null;
    const scheduleRebuild = () => {
      if (rebuildFrameId !== null) return;
      rebuildFrameId = requestAnimationFrame(() => {
        rebuildFrameId = null;
        rebuildRegistry(registry);
      });
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      const keyIds = eventKeyToKeyIds(event);
      if (keyIds.length) setPressed(registry, keyIds, true);
    };
    const handleKeyUp = (event: KeyboardEvent) => {
      const keyIds = eventKeyToKeyIds(event);
      if (keyIds.length) setPressed(registry, keyIds, false);
    };
    const clearPressed = () => {
      registry.pressedKeyIds.clear();
      for (const elements of registry.elementsByKeyId.values()) {
        for (const el of elements) {
          if (el.isConnected) el.removeAttribute(PRESSED_ATTR);
        }
      }
    };

    rebuildRegistry(registry);
    const observer = new MutationObserver((mutations) => {
      if (shouldRebuild(mutations)) scheduleRebuild();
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
      if (rebuildFrameId !== null) cancelAnimationFrame(rebuildFrameId);
      observer.disconnect();
      document.removeEventListener('keydown', handleKeyDown, capture);
      document.removeEventListener('keyup', handleKeyUp, capture);
      window.removeEventListener('blur', clearPressed);
    };
  }, []);
}
