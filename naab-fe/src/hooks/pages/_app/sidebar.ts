import { useCallback, useEffect, useState } from 'react';
import {
  buildAppearancePreferencesUpdate,
  scheduleUserPreferencesUpdate
} from '@/lib/convex/user-preferences-sync';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useMobileSidebarDialog } from '@/stores/dialogs/selectors';
import { resolveSidebarLastOpenForPreference } from '@/hooks/pages/_app/settings/settings-appearance.logic';
import { useUserPreferencesStore } from '@/stores/user-preferences';

export type SidebarHook = ReturnType<typeof useSidebar>;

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
    resolveSidebarLastOpenForPreference(sidebarPreference, sidebarLastOpen)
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
    const next = !isOpen;
    setIsOpen(next);
    if (!isTablet) {
      setAppearance({ sidebarLastOpen: next });
      scheduleUserPreferencesUpdate(
        buildAppearancePreferencesUpdate(
          useUserPreferencesStore.getState().appearance
        )
      );
    }
  }, [isOpen, isTablet, setAppearance]);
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
