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

const equalKeys = (a: string[], b: string[]) =>
  a === b || (a.length === b.length && a.every((k, i) => k === b[i]));

export const useSidebarNavStore = create<SidebarNavState>((set) => ({
  expandedKeys: [],
  expansionMode: 'pathname',
  pathnameExpansionFromSidebar: false,
  pendingSidebarNavigation: false,
  markPendingSidebarNavigation: () =>
    set((s) => (s.pendingSidebarNavigation ? s : { pendingSidebarNavigation: true })),
  setExpandedKeysWithContext: (keys, context) => {
    set((state) => {
      const next = typeof keys === 'function' ? keys(state.expandedKeys) : keys;
      const expandedKeys = equalKeys(state.expandedKeys, next)
        ? state.expandedKeys
        : next;
      const keysChanged = expandedKeys !== state.expandedKeys;
      const isToggle = context.mode === 'toggle';
      const expansionMode: ExpansionMode = isToggle ? 'toggle' : 'pathname';
      const pathnameExpansionFromSidebar = isToggle
        ? state.pathnameExpansionFromSidebar
        : keysChanged || state.expansionMode !== 'pathname'
          ? (context.pathnameFromSidebar ?? false)
          : state.pathnameExpansionFromSidebar;

      if (
        !keysChanged &&
        state.expansionMode === expansionMode &&
        (isToggle ||
          state.pathnameExpansionFromSidebar === pathnameExpansionFromSidebar) &&
        !state.pendingSidebarNavigation
      ) {
        return state;
      }

      return {
        expandedKeys,
        expansionMode,
        pathnameExpansionFromSidebar,
        pendingSidebarNavigation: false
      };
    });
  }
}));
