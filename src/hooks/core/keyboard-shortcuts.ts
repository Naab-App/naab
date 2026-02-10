import { useEffect } from 'react';

import type { KeyboardShortcut } from '@/stores/keyboard-shortcuts';
import { useKeyboardShortcutsStore } from '@/stores/keyboard-shortcuts';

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
  }, [registerShortcut, unregisterShortcut, shortcut]);
}
