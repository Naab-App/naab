import { useEffect } from 'react';

import {
  type KeyboardShortcut,
  useKeyboardShortcutsStore
} from '@/stores/keyboard-shortcuts';

const EDITABLE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

const normalizeKey = (key: string) => key.toLowerCase();

const isEditableElement = (element: HTMLElement | null) => {
  if (!element) return false;
  if (EDITABLE_TAGS.has(element.tagName)) return true;
  if (element.isContentEditable) return true;
  return element.getAttribute('role') === 'textbox';
};

const matchesShortcut = (shortcut: KeyboardShortcut, event: KeyboardEvent) => {
  if (normalizeKey(event.key) !== normalizeKey(shortcut.key)) {
    return false;
  }

  if (shortcut.mod !== undefined) {
    const hasMod = event.ctrlKey || event.metaKey;
    if (shortcut.mod !== hasMod) {
      return false;
    }
  } else {
    if ((shortcut.ctrl ?? false) !== event.ctrlKey) return false;
    if ((shortcut.meta ?? false) !== event.metaKey) return false;
  }

  if ((shortcut.alt ?? false) !== event.altKey) return false;
  if ((shortcut.shift ?? false) !== event.shiftKey) return false;

  return true;
};

export function KeyboardShortcutsManager() {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;

      const { shortcuts } = useKeyboardShortcutsStore.getState();
      const shortcutList = Object.values(shortcuts);
      if (!shortcutList.length) return;

      const target =
        (event.target as HTMLElement | null) ??
        (document.activeElement as HTMLElement | null);
      const isEditable = isEditableElement(target);

      for (const shortcut of shortcutList) {
        if (shortcut.enabled === false) continue;
        if (event.repeat && !shortcut.allowRepeat) continue;
        if (isEditable && !shortcut.allowInInput) continue;
        if (!matchesShortcut(shortcut, event)) continue;

        if (shortcut.preventDefault) {
          event.preventDefault();
        }
        if (shortcut.stopPropagation) {
          event.stopPropagation();
        }

        shortcut.handler(event);
        return;
      }
    };

    document.addEventListener('keydown', handleKeyDown, { capture: true });

    return () => {
      document.removeEventListener('keydown', handleKeyDown, { capture: true });
    };
  }, []);

  return null;
}
