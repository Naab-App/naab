import { create } from 'zustand';

interface OpenDialogsState {
  openDialogIds: Set<string>;
  register: (id: string) => void;
  unregister: (id: string) => void;
  hasOpenDialogs: () => boolean;
}

export const useOpenDialogsStore = create<OpenDialogsState>()((set, get) => ({
  openDialogIds: new Set(),
  register: (id: string) =>
    set((state) => {
      const next = new Set(state.openDialogIds);
      next.add(id);
      return { openDialogIds: next };
    }),
  unregister: (id: string) =>
    set((state) => {
      if (!state.openDialogIds.has(id)) return state;
      const next = new Set(state.openDialogIds);
      next.delete(id);
      return { openDialogIds: next };
    }),
  hasOpenDialogs: () => get().openDialogIds.size > 0
}));
