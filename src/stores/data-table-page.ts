import { create } from 'zustand';

interface DataTablePageState {
  mountCount: number;
  focusSearch: (() => void) | null;
  togglePageSizeSelector: (() => void) | null;
  register: () => void;
  unregister: () => void;
  setFocusSearch: (fn: () => void) => void;
  clearFocusSearch: () => void;
  setTogglePageSizeSelector: (fn: () => void) => void;
  clearTogglePageSizeSelector: () => void;
}

export const useDataTablePageStore = create<DataTablePageState>()((set) => ({
  mountCount: 0,
  focusSearch: null,
  togglePageSizeSelector: null,
  register: () => set((state) => ({ mountCount: state.mountCount + 1 })),
  unregister: () =>
    set((state) => ({ mountCount: Math.max(0, state.mountCount - 1) })),
  setFocusSearch: (fn) => set({ focusSearch: fn }),
  clearFocusSearch: () => set({ focusSearch: null }),
  setTogglePageSizeSelector: (fn) => set({ togglePageSizeSelector: fn }),
  clearTogglePageSizeSelector: () => set({ togglePageSizeSelector: null })
}));
