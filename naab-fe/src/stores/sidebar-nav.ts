import { create } from 'zustand';

type ExpansionMode = 'toggle' | 'pathname';

interface SidebarNavState {
  expandedKeys: string[];
  expansionMode: ExpansionMode;
  pathnameExpansionFromSidebar: boolean;
  pendingSidebarNavigation: boolean;
  markPendingSidebarNavigation: () => void;
  setExpandedKeysWithContext: (
    keys: string[] | ((prev: string[]) => string[]),
    context: { mode: ExpansionMode; pathnameFromSidebar?: boolean }
  ) => void;
}

export const useSidebarNavStore = create<SidebarNavState>((set) => ({
  expandedKeys: [],
  expansionMode: 'pathname',
  pathnameExpansionFromSidebar: false,
  pendingSidebarNavigation: false,
  markPendingSidebarNavigation: () =>
    set({
      pendingSidebarNavigation: true,
      pathnameExpansionFromSidebar: true
    }),
  setExpandedKeysWithContext: (keys, context) => {
    set((state) => {
      const nextKeys =
        typeof keys === 'function' ? keys(state.expandedKeys) : keys;
      if (context.mode === 'toggle') {
        return {
          expandedKeys: nextKeys,
          expansionMode: 'toggle',
          pendingSidebarNavigation: false
        };
      }

      const pathnameFromSidebar = context.pathnameFromSidebar ?? false;

      return {
        expandedKeys: nextKeys,
        expansionMode: 'pathname',
        pathnameExpansionFromSidebar: pathnameFromSidebar,
        pendingSidebarNavigation: false
      };
    });
  }
}));
