import { useEffect } from 'react';

import { useKeyboardShortcutsStore } from '@/stores/keyboard-shortcuts';
import type { KeyboardShortcut } from '@/stores/keyboard-shortcuts';

export function useKeyboardShortcut(shortcut: KeyboardShortcut) {
  const registerShortcut = useKeyboardShortcutsStore(
    (state) => state.registerShortcut
  );
  const unregisterShortcut = useKeyboardShortcutsStore(
    (state) => state.unregisterShortcut
  );

  useEffect(() => {
    registerShortcut(shortcut);

    return () => {
      unregisterShortcut(shortcut.id);
    };
  }, [
    registerShortcut,
    unregisterShortcut,
    shortcut.id,
    shortcut.key,
    shortcut.ctrl,
    shortcut.meta,
    shortcut.alt,
    shortcut.shift,
    shortcut.mod,
    shortcut.allowInInput,
    shortcut.preventDefault,
    shortcut.stopPropagation,
    shortcut.allowRepeat,
    shortcut.enabled,
    shortcut.global,
    shortcut.handler
  ]);
}
