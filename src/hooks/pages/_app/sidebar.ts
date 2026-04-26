import { useCallback, useEffect, useState } from 'react';
import {
  buildAppearancePreferencesUpdate,
  scheduleUserPreferencesUpdate
} from '@/lib/convex/user-preferences-sync';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useMobileSidebarDialog } from '@/stores/dialogs/selectors';
import {
  type SidebarPreference,
  useUserPreferencesStore
} from '@/stores/user-preferences';

export type SidebarHook = ReturnType<typeof useSidebar>;

function resolveInitialOpen(
  sidebarPreference: SidebarPreference,
  sidebarLastOpen: boolean
) {
  switch (sidebarPreference) {
    case 'closed':
      return false;
    case 'remember':
      return sidebarLastOpen;
    default:
      return true;
  }
}

export function useSidebar() {
  const { isTablet, isMobile } = useBreakpoint();
  const sidebarPreference = useUserPreferencesStore(
    (state) => state.appearance.sidebar
  );
  const sidebarLastOpen = useUserPreferencesStore(
    (state) => state.appearance.sidebarLastOpen
  );
  const setAppearance = useUserPreferencesStore((state) => state.setAppearance);

  const [isOpen, setIsOpen] = useState(() =>
    resolveInitialOpen(sidebarPreference, sidebarLastOpen)
  );
  const mobileSidebar = useMobileSidebarDialog();

  useEffect(() => {
    if (sidebarPreference === 'open') {
      setIsOpen(true);

      return;
    }
    if (sidebarPreference === 'closed') {
      setIsOpen(false);
    }
  }, [sidebarPreference]);

  useEffect(() => {
    if (sidebarPreference === 'remember') {
      setIsOpen(sidebarLastOpen);
    }
  }, [sidebarPreference, sidebarLastOpen]);

  const effectiveIsOpen = isTablet ? false : isOpen;
  const toggleOpen = useCallback(() => {
    setIsOpen((prev) => {
      const next = !prev;
      if (!isTablet) {
        setAppearance({ sidebarLastOpen: next });
        scheduleUserPreferencesUpdate(
          buildAppearancePreferencesUpdate(
            useUserPreferencesStore.getState().appearance
          )
        );
      }

      return next;
    });
  }, [isTablet, setAppearance]);
  const closeMobile = useCallback(() => mobileSidebar.close(), [mobileSidebar]);

  return {
    isOpen: effectiveIsOpen,
    isMobile,
    isMobileOpen: mobileSidebar.isOpen,
    isTablet,
    canExpand: !effectiveIsOpen,
    toggleOpen,
    toggleWithHotkey: toggleOpen,
    closeMobile
  };
}
