import { useEffect } from 'react';
import { useConnectionStore } from '@/stores/connection';
import { useDialogsStore } from '@/stores/dialogs/store';
import type { KeyboardShortcut } from '@/stores/keyboard-shortcuts';
import { useKeyboardShortcutsStore } from '@/stores/keyboard-shortcuts';

const EDITABLE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

function normalizeKey(key: string | undefined) {
  return key?.toLowerCase() ?? '';
}

function isEditableElement(element: HTMLElement | null) {
  if (!element) return false;
  if (EDITABLE_TAGS.has(element.tagName)) return true;
  if (element.isContentEditable) return true;

  return element.getAttribute('role') === 'textbox';
}

function matchesShortcut(shortcut: KeyboardShortcut, event: KeyboardEvent) {
  if (normalizeKey(event.key) !== normalizeKey(shortcut.key)) return false;

  if (shortcut.mod !== undefined) {
    const hasMod = event.ctrlKey || event.metaKey;
    if (shortcut.mod !== hasMod) return false;
  } else {
    if ((shortcut.ctrl ?? false) !== event.ctrlKey) return false;
    if ((shortcut.meta ?? false) !== event.metaKey) return false;
  }

  if ((shortcut.alt ?? false) !== event.altKey) return false;
  if ((shortcut.shift ?? false) !== event.shiftKey) return false;

  return true;
}

function handleEnterKey(event: KeyboardEvent, target: HTMLElement | null) {
  if (normalizeKey(event.key) !== 'enter') return false;
  if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey)
    return false;
  if (target?.tagName === 'TEXTAREA') return false;

  const activeElement =
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;

  if (
    target?.isContentEditable ||
    target?.closest?.('[contenteditable="true"], [role="textbox"]') ||
    activeElement?.isContentEditable ||
    activeElement?.closest('[contenteditable="true"], [role="textbox"]')
  ) {
    return false;
  }

  const dialogsStore = useDialogsStore.getState();
  const topHandler = dialogsStore.getTopSubmitHandler();

  if (topHandler && !topHandler.isDisabled?.()) {
    dialogsStore.setEnterPressed(true);
    event.preventDefault();
    event.stopPropagation();

    return true;
  }

  return false;
}

function handleShortcut(
  event: KeyboardEvent,
  shortcut: KeyboardShortcut,
  hasOpenDialogs: boolean
) {
  if (hasOpenDialogs && !shortcut.global) {
    useDialogsStore.getState().closeAll();
  }

  if (shortcut.preventDefault) event.preventDefault();
  if (shortcut.stopPropagation) event.stopPropagation();

  shortcut.handler(event);
}

function createKeyDownHandler() {
  return (event: KeyboardEvent) => {
    if (!event.key || event.defaultPrevented || event.isComposing) return;
    if (useConnectionStore.getState().issue) return;

    const target =
      (event.target as HTMLElement | null) ??
      (document.activeElement as HTMLElement | null);

    if (handleEnterKey(event, target)) return;

    const dialogsStore = useDialogsStore.getState();
    if (dialogsStore.isOpen('commandPalette')) return;

    const { shortcuts } = useKeyboardShortcutsStore.getState();
    const shortcutList = Object.values(shortcuts);
    if (!shortcutList.length) return;

    const isEditable = isEditableElement(target);
    const hasOpenDialogs = dialogsStore.hasOpenDialogs();

    for (const shortcut of shortcutList) {
      if (shortcut.enabled === false) continue;
      if (event.repeat && !shortcut.allowRepeat) continue;
      if (isEditable && !shortcut.allowInInput) continue;
      if (!matchesShortcut(shortcut, event)) continue;

      handleShortcut(event, shortcut, hasOpenDialogs);

      return;
    }
  };
}

function createKeyUpHandler() {
  return (event: KeyboardEvent) => {
    if (normalizeKey(event.key) !== 'enter') return;

    const dialogsStore = useDialogsStore.getState();
    const wasPressed = dialogsStore.isEnterPressed;
    dialogsStore.setEnterPressed(false);

    if (wasPressed) {
      dialogsStore.triggerTopSubmit();
    }
  };
}

export function useKeyboardShortcutsManager() {
  useEffect(() => {
    const handleKeyDown = createKeyDownHandler();
    const handleKeyUp = createKeyUpHandler();

    document.addEventListener('keydown', handleKeyDown, { capture: true });
    document.addEventListener('keyup', handleKeyUp, { capture: true });

    return () => {
      document.removeEventListener('keydown', handleKeyDown, { capture: true });
      document.removeEventListener('keyup', handleKeyUp, { capture: true });
    };
  }, []);
}
