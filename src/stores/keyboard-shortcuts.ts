import { create } from 'zustand';

export interface KeyboardShortcut {
  id: string;
  key: string;
  ctrl?: boolean;
  meta?: boolean;
  alt?: boolean;
  shift?: boolean;
  mod?: boolean;
  allowInInput?: boolean;
  preventDefault?: boolean;
  stopPropagation?: boolean;
  allowRepeat?: boolean;
  enabled?: boolean;

  global?: boolean;
  handler: (event: KeyboardEvent) => void;
}

interface KeyboardShortcutsState {
  shortcuts: Record<string, KeyboardShortcut>;
  registerShortcut: (shortcut: KeyboardShortcut) => void;
  unregisterShortcut: (id: string) => void;
}

export const useKeyboardShortcutsStore = create<KeyboardShortcutsState>()(
  (set) => ({
    shortcuts: {},
    registerShortcut: (shortcut) =>
      set((state) => ({
        shortcuts: { ...state.shortcuts, [shortcut.id]: shortcut }
      })),
    unregisterShortcut: (id) =>
      set((state) => {
        if (!state.shortcuts[id]) {
          return state;
        }
        const next = { ...state.shortcuts };
        delete next[id];

        return { shortcuts: next };
      })
  })
);
