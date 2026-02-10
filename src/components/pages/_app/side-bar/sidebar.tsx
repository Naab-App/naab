import { useEffect } from 'react';

import { AnimatePresence, motion, useMotionValue } from 'motion/react';

import { useDirection, useSwipeToDismiss } from '@/hooks/common';
import { useSidebar } from '@/hooks/pages/_app';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { cn } from '@/utils/common';

import { ClinicSwitcher } from './clinic-switcher';
import { GlobalSearch } from './global-search';
import { NavigationLinks } from './navigation-links/navigation-links';
import { SideBarHeader } from './sidebar-header';
import { UpgradeReminder } from './upgrade-reminder';

const INSTANT_TRANSITION = { duration: 0 };

function MobileSidebar() {
  const { isMobileOpen, closeMobile } = useSidebar();
  const direction = useDirection();
  const reduceMotion = useUserPreferencesStore(
    (s) => s.appearance.reduceMotion
  );
  const translateX = direction === 'rtl' ? '100%' : '-100%';
  const backdropTransition = reduceMotion
    ? INSTANT_TRANSITION
    : { duration: 0.2 };
  const panelTransition = reduceMotion
    ? INSTANT_TRANSITION
    : { duration: 0.25, ease: 'easeOut' as const };
  const backdropInitial = reduceMotion ? { opacity: 1 } : { opacity: 0 };
  const backdropAnimate = { opacity: 1 };
  const backdropExit = { opacity: 0 };
  const panelInitial = reduceMotion ? { x: 0 } : { x: translateX };
  const panelAnimate = { x: 0 };
  const panelExit = reduceMotion ? { x: 0 } : { x: translateX };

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

  return (
    <div className="md:hidden">
      <AnimatePresence>
        {isMobileOpen && (
          <>
            <motion.div
              initial={backdropInitial}
              animate={backdropAnimate}
              exit={backdropExit}
              transition={backdropTransition}
              className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
              onClick={closeMobile}
            />
            <motion.aside
              initial={panelInitial}
              animate={panelAnimate}
              exit={panelExit}
              transition={panelTransition}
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
