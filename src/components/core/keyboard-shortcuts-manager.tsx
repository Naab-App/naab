import { useEffect } from 'react';

import { useCommandPaletteStore } from '@/stores/command-palette';
import { useDialogSubmitStore } from '@/stores/dialog-submit';
import { useHealthCheckStore } from '@/stores/health-check';
import {
  type KeyboardShortcut,
  useKeyboardShortcutsStore
} from '@/stores/keyboard-shortcuts';
import { useOpenDialogsStore } from '@/stores/open-dialogs';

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

      // Disable all shortcuts when backend is down (health check modal is open)
      const isBackendDown = useHealthCheckStore.getState().isBackendDown;
      if (isBackendDown) {
        return;
      }

      const target =
        (event.target as HTMLElement | null) ??
        (document.activeElement as HTMLElement | null);
      const isEditable = isEditableElement(target);

      if (
        normalizeKey(event.key) === 'enter' &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !event.shiftKey
      ) {
        if (!isEditable) {
          const store = useDialogSubmitStore.getState();
          const topHandler = store.getTopHandler();

          // Set enter pressed state for visual feedback
          if (topHandler && !topHandler.isDisabled?.()) {
            store.setEnterPressed(true);
          }

          const triggered = store.triggerTopSubmit();
          if (triggered) {
            event.preventDefault();
            event.stopPropagation();
            return;
          }
        }
      }

      // Skip shortcut handling if command palette is open (it handles its own shortcuts)
      const isCommandPaletteOpen = useCommandPaletteStore.getState().isOpen;
      if (isCommandPaletteOpen) {
        return;
      }

      const { shortcuts } = useKeyboardShortcutsStore.getState();
      const shortcutList = Object.values(shortcuts);
      if (!shortcutList.length) return;

      const openDialogsStore = useOpenDialogsStore.getState();
      const hasOpenDialogs = openDialogsStore.hasOpenDialogs();

      for (const shortcut of shortcutList) {
        if (shortcut.enabled === false) continue;
        if (event.repeat && !shortcut.allowRepeat) continue;
        if (isEditable && !shortcut.allowInInput) continue;
        if (!matchesShortcut(shortcut, event)) continue;

        // If dialogs are open and this is not a global shortcut, close them first
        if (hasOpenDialogs && !shortcut.global) {
          openDialogsStore.closeAll();
        }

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

    const handleKeyUp = (event: KeyboardEvent) => {
      if (normalizeKey(event.key) === 'enter') {
        useDialogSubmitStore.getState().setEnterPressed(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown, { capture: true });
    document.addEventListener('keyup', handleKeyUp, { capture: true });

    return () => {
      document.removeEventListener('keydown', handleKeyDown, { capture: true });
      document.removeEventListener('keyup', handleKeyUp, { capture: true });
    };
  }, []);

  return null;
}
