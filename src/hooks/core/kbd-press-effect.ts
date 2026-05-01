import { useEffect } from 'react';

const KBD_SELECTOR = '[data-slot="kbd"][data-key-id]';
const PRESSED_ATTR = 'data-pressed';

interface KbdPressRegistry {
  elementsByKeyId: Map<string, Set<HTMLElement>>;
  pressedKeyIds: Set<string>;
}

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

function addElementToRegistry(
  registry: KbdPressRegistry,
  element: HTMLElement
) {
  const elementKeyId = element.getAttribute('data-key-id');
  if (!elementKeyId) return;

  let elements = registry.elementsByKeyId.get(elementKeyId);
  if (!elements) {
    elements = new Set();
    registry.elementsByKeyId.set(elementKeyId, elements);
  }

  elements.add(element);

  if (registry.pressedKeyIds.has(elementKeyId)) {
    element.setAttribute(PRESSED_ATTR, 'true');
  } else {
    element.removeAttribute(PRESSED_ATTR);
  }
}

function rebuildRegistry(registry: KbdPressRegistry) {
  registry.elementsByKeyId.clear();

  const elements = document.querySelectorAll<HTMLElement>(KBD_SELECTOR);
  for (const element of elements) {
    addElementToRegistry(registry, element);
  }
}

function setPressed(
  registry: KbdPressRegistry,
  keyIds: string[],
  pressed: boolean
) {
  for (const keyId of keyIds) {
    if (pressed) {
      registry.pressedKeyIds.add(keyId);
    } else {
      registry.pressedKeyIds.delete(keyId);
    }

    const elements = registry.elementsByKeyId.get(keyId);
    if (!elements) continue;

    for (const element of elements) {
      if (!element.isConnected) {
        elements.delete(element);
      } else if (pressed) {
        element.setAttribute(PRESSED_ATTR, 'true');
      } else {
        element.removeAttribute(PRESSED_ATTR);
      }
    }
  }
}

function hasKbdElement(node: Node) {
  return (
    node instanceof HTMLElement &&
    (node.matches(KBD_SELECTOR) || node.querySelector(KBD_SELECTOR) !== null)
  );
}

function shouldRebuildRegistry(mutations: MutationRecord[]) {
  for (const mutation of mutations) {
    if (mutation.type === 'attributes' && hasKbdElement(mutation.target)) {
      return true;
    }

    for (const node of mutation.addedNodes) {
      if (hasKbdElement(node)) return true;
    }

    for (const node of mutation.removedNodes) {
      if (hasKbdElement(node)) return true;
    }
  }

  return false;
}

export function useKbdPressEffect() {
  useEffect(() => {
    const registry: KbdPressRegistry = {
      elementsByKeyId: new Map(),
      pressedKeyIds: new Set()
    };
    let rebuildFrameId: number | null = null;

    const scheduleRegistryRebuild = () => {
      if (rebuildFrameId !== null) return;
      rebuildFrameId = window.requestAnimationFrame(() => {
        rebuildFrameId = null;
        rebuildRegistry(registry);
      });
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      const keyIds = eventKeyToKeyIds(event);
      if (keyIds.length === 0) return;
      setPressed(registry, keyIds, true);
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      const keyIds = eventKeyToKeyIds(event);
      if (keyIds.length === 0) return;
      setPressed(registry, keyIds, false);
    };

    const handleBlur = () => {
      registry.pressedKeyIds.clear();

      for (const elements of registry.elementsByKeyId.values()) {
        for (const element of elements) {
          if (element.isConnected) {
            element.removeAttribute(PRESSED_ATTR);
          }
        }
      }
    };

    rebuildRegistry(registry);

    const mutationObserver = new MutationObserver((mutations) => {
      if (shouldRebuildRegistry(mutations)) {
        scheduleRegistryRebuild();
      }
    });
    mutationObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ['data-key-id', 'data-slot'],
      childList: true,
      subtree: true
    });

    document.addEventListener('keydown', handleKeyDown, { capture: true });
    document.addEventListener('keyup', handleKeyUp, { capture: true });
    window.addEventListener('blur', handleBlur);

    return () => {
      if (rebuildFrameId !== null) {
        window.cancelAnimationFrame(rebuildFrameId);
      }
      mutationObserver.disconnect();
      document.removeEventListener('keydown', handleKeyDown, { capture: true });
      document.removeEventListener('keyup', handleKeyUp, { capture: true });
      window.removeEventListener('blur', handleBlur);
    };
  }, []);
}
