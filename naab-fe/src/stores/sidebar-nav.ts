import { create } from 'zustand';
import { setFieldIfChanged } from '@/stores/zustand-utils';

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

function areExpandedKeysEqual(previous: string[], next: string[]) {
  return (
    previous === next ||
    (previous.length === next.length &&
      previous.every((key, index) => key === next[index]))
  );
}

export const useSidebarNavStore = create<SidebarNavState>((set) => ({
  expandedKeys: [],
  expansionMode: 'pathname',
  pathnameExpansionFromSidebar: false,
  pendingSidebarNavigation: false,
  markPendingSidebarNavigation: () =>
    setFieldIfChanged(set, 'pendingSidebarNavigation', true),
  setExpandedKeysWithContext: (keys, context) => {
    set((state) => {
      const nextKeys =
        typeof keys === 'function' ? keys(state.expandedKeys) : keys;
      const expandedKeys = areExpandedKeysEqual(state.expandedKeys, nextKeys)
        ? state.expandedKeys
        : nextKeys;
      const expandedKeysChanged = expandedKeys !== state.expandedKeys;

      if (context.mode === 'toggle') {
        if (
          !expandedKeysChanged &&
          state.expansionMode === 'toggle' &&
          !state.pendingSidebarNavigation
        ) {
          return state;
        }

        return {
          expandedKeys,
          expansionMode: 'toggle',
          pendingSidebarNavigation: false
        };
      }

      const pathnameFromSidebar =
        expandedKeysChanged || state.expansionMode !== 'pathname'
          ? (context.pathnameFromSidebar ?? false)
          : state.pathnameExpansionFromSidebar;

      if (
        !expandedKeysChanged &&
        state.expansionMode === 'pathname' &&
        state.pathnameExpansionFromSidebar === pathnameFromSidebar &&
        !state.pendingSidebarNavigation
      ) {
        return state;
      }

      return {
        expandedKeys,
        expansionMode: 'pathname',
        pathnameExpansionFromSidebar: pathnameFromSidebar,
        pendingSidebarNavigation: false
      };
    });
  }
}));
