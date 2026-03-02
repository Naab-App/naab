import { create } from 'zustand';

interface SidebarNavState {
  expandedKeys: string[];
  setExpandedKeys: (
    keys: string[] | ((prev: string[]) => string[])
  ) => void;
}

export const useSidebarNavStore = create<SidebarNavState>((set) => ({
  expandedKeys: [],
  setExpandedKeys: (keys) =>
    set((state) => ({
      expandedKeys:
        typeof keys === 'function' ? keys(state.expandedKeys) : keys
    }))
}));
