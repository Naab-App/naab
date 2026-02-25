import { create } from 'zustand';

interface SidebarNavState {
  expandedKey: string | null;
  setExpandedKey: (
    key: string | null | ((prev: string | null) => string | null)
  ) => void;
}

export const useSidebarNavStore = create<SidebarNavState>((set) => ({
  expandedKey: null,
  setExpandedKey: (key) =>
    set((state) => ({
      expandedKey: typeof key === 'function' ? key(state.expandedKey) : key
    }))
}));
