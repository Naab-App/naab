import { useEffect } from 'react';

import { AnimatePresence, motion, useMotionValue } from 'framer-motion';

import { ClinicSwitcher } from './clinic-switcher';
import { GlobalSearch } from './global-search';
import { NavigationLinks } from './navigation-links/navigation-links';
import { SideBarHeader } from './sidebar-header';
import { UpgradeReminder } from './upgrade-reminder';
import { useDirection, useSwipeToDismiss } from '@/hooks/common';
import { useSidebar } from '@/hooks/pages/_app';
import { cn } from '@/utils/common';

function MobileSidebar() {
  const { isMobileOpen, closeMobile } = useSidebar();
  const direction = useDirection();

  const mobileSidebarHook = {
    isOpen: true,
    isMobile: true,
    isMobileOpen: true,
    isTablet: false,
    toggleOpen: closeMobile,
    closeMobile
  };

  const swipeDirection = direction === 'rtl' ? 'right' : 'left';
  const motionValue = useMotionValue(0);
  const { dragProps } = useSwipeToDismiss({
    direction: swipeDirection,
    onDismiss: closeMobile
  });

  useEffect(() => {
    if (isMobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileOpen]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isMobileOpen) {
        closeMobile();
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isMobileOpen, closeMobile]);

  const translateX = direction === 'rtl' ? '100%' : '-100%';

  return (
    <div className="md:hidden">
      <AnimatePresence>
        {isMobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
              onClick={closeMobile}
            />
            <motion.aside
              initial={{ x: translateX }}
              animate={{ x: 0 }}
              exit={{ x: translateX }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              style={{ x: motionValue }}
              {...dragProps}
              className={cn(
                'fixed inset-y-0 start-0 z-50 w-[85vw] max-w-72 bg-background-surface border-e flex flex-col safe-top safe-bottom'
              )}
            >
              <div className="flex items-center p-3 border-b border-border-default">
                <SideBarHeader sidebar={mobileSidebarHook} />
              </div>
              <div className="flex flex-1 flex-col p-3 gap-y-3 overflow-y-auto">
                <GlobalSearch sidebar={mobileSidebarHook} />
                <NavigationLinks
                  sidebar={mobileSidebarHook}
                  onNavigate={closeMobile}
                />
                <UpgradeReminder sidebar={mobileSidebarHook} />
              </div>
              <ClinicSwitcher sidebar={mobileSidebarHook} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function DesktopSidebar() {
  const sidebar = useSidebar();

  return (
    <div
      className={cn(
        'relative hidden md:flex flex-col h-full bg-background-surface border-e transition-all duration-300 group',
        sidebar.isOpen ? 'w-70' : 'w-17'
      )}
    >
      <div className="flex flex-1 flex-col p-3 gap-y-3 overflow-hidden">
        <SideBarHeader sidebar={sidebar} />
        <GlobalSearch sidebar={sidebar} />
        <div className="flex-1 min-h-0 overflow-y-auto hide-scrollbar">
          <NavigationLinks sidebar={sidebar} />
        </div>
        <UpgradeReminder sidebar={sidebar} />
      </div>
      <ClinicSwitcher sidebar={sidebar} />
    </div>
  );
}

export function Sidebar() {
  return (
    <>
      <MobileSidebar />
      <DesktopSidebar />
    </>
  );
}
