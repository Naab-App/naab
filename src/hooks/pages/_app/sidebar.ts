import { useCallback, useState } from 'react';

import { useBreakpoint } from '@/hooks/common';
import { useMobileSidebarDialog } from '@/stores/dialogs';

export type SidebarHook = ReturnType<typeof useSidebar>;

export function useSidebar() {
  const { isTablet, isMobile } = useBreakpoint();
  const [isOpen, setIsOpen] = useState(true);
  const mobileSidebar = useMobileSidebarDialog();

  const effectiveIsOpen = isTablet ? false : isOpen;
  const toggleOpen = () => setIsOpen(!isOpen);
  const closeMobile = useCallback(() => mobileSidebar.close(), [mobileSidebar]);

  return {
    isOpen: effectiveIsOpen,
    isMobile,
    isMobileOpen: mobileSidebar.isOpen,
    isTablet,
    toggleOpen,
    closeMobile
  };
}
