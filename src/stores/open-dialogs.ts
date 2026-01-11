import { create } from 'zustand';

interface DialogEntry {
  closeCallback: () => void;
}

interface OpenDialogsState {
  dialogs: Map<string, DialogEntry>;
  register: (id: string, closeCallback: () => void) => void;
  unregister: (id: string) => void;
  hasOpenDialogs: () => boolean;
  closeAll: () => void;
}

export const useOpenDialogsStore = create<OpenDialogsState>()((set, get) => ({
  dialogs: new Map(),
  register: (id: string, closeCallback: () => void) =>
    set((state) => {
      const next = new Map(state.dialogs);
      next.set(id, { closeCallback });
      return { dialogs: next };
    }),
  unregister: (id: string) =>
    set((state) => {
      if (!state.dialogs.has(id)) return state;
      const next = new Map(state.dialogs);
      next.delete(id);
      return { dialogs: next };
    }),
  hasOpenDialogs: () => get().dialogs.size > 0,
  closeAll: () => {
    const { dialogs } = get();
    // Call all close callbacks
    for (const entry of dialogs.values()) {
      entry.closeCallback();
    }
  }
}));
