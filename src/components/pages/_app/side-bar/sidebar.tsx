import { useEffect, useMemo } from 'react';
import { useHotkey } from '@tanstack/react-hotkeys';
import { AnimatePresence, motion, useMotionValue } from 'motion/react';
import { ClinicSwitcher } from '@/components/pages/_app/side-bar/clinic-switcher';
import { GlobalSearch } from '@/components/pages/_app/side-bar/global-search';
import {
  CLINIC_LINKS,
  NavigationLinks,
  PATIENT_LINKS,
  SETTINGS_LINKS
} from '@/components/pages/_app/side-bar/navigation-links/navigation-links';
import { SideBarHeader } from '@/components/pages/_app/side-bar/sidebar-header';
import { UpgradeReminder } from '@/components/pages/_app/side-bar/upgrade-reminder';
import { useDirection } from '@/hooks/common/use-direction';
import { useSwipeToDismiss } from '@/hooks/common/use-swipe-to-dismiss';
import { useClinicSwitcher } from '@/hooks/pages/_app/side-bar/clinic-switcher';
import { useNavigationLinks } from '@/hooks/pages/_app/side-bar/navigation-links';
import { useUpgradeReminder } from '@/hooks/pages/_app/side-bar/upgrade-reminder';
import { useSidebar } from '@/hooks/pages/_app/sidebar';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { cn } from '@/utils/common/cn';

const INSTANT_TRANSITION = { duration: 0 };

const LINK_CONFIGS = {
  patientLinks: PATIENT_LINKS,
  clinicLinks: CLINIC_LINKS,
  settingsLinks: SETTINGS_LINKS
};

export function Sidebar() {
  const sidebar = useSidebar();
  const direction = useDirection();
  const reduceMotion = useUserPreferencesStore(
    (state) => state.appearance.reduceMotion
  );

  const translateX = direction === 'rtl' ? '100%' : '-100%';
  const backdropTransition = reduceMotion
    ? INSTANT_TRANSITION
    : { duration: 0.2 };
  const panelTransition = reduceMotion
    ? INSTANT_TRANSITION
    : { duration: 0.25, ease: 'easeOut' as const };
  const backdropInitial = reduceMotion ? { opacity: 1 } : { opacity: 0 };
  const panelInitial = reduceMotion ? { x: 0 } : { x: translateX };
  const panelExit = reduceMotion ? { x: 0 } : { x: translateX };

  const mobileSidebar = useMemo<SidebarHook>(
    () => ({
      isOpen: true,
      isMobile: true,
      isMobileOpen: true,
      isTablet: false,
      toggleOpen: sidebar.closeMobile,
      closeMobile: sidebar.closeMobile
    }),
    [sidebar.closeMobile]
  );

  const swipeDirection = direction === 'rtl' ? 'right' : 'left';
  const motionValue = useMotionValue(0);
  const swipeToDismiss = useSwipeToDismiss({
    direction: swipeDirection,
    onDismiss: sidebar.closeMobile
  });

  useEffect(() => {
    if (sidebar.isMobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [sidebar.isMobileOpen]);

  useHotkey(
    'Escape',
    () => {
      if (sidebar.isMobileOpen) {
        sidebar.closeMobile();
      }
    },
    {
      enabled: sidebar.isMobileOpen,
      ignoreInputs: false,
      conflictBehavior: 'allow'
    }
  );

  const mobileNavigationLinks = useNavigationLinks({
    sidebar: mobileSidebar,
    ...LINK_CONFIGS
  });
  const mobileUpgradeReminder = useUpgradeReminder({
    sidebar: mobileSidebar
  });

  const desktopNavigationLinks = useNavigationLinks({
    sidebar,
    ...LINK_CONFIGS
  });
  const desktopUpgradeReminder = useUpgradeReminder({ sidebar });
  const clinicSwitcher = useClinicSwitcher();

  return (
    <>
      <div className="md:hidden">
        <AnimatePresence>
          {sidebar.isMobileOpen && (
            <>
              <motion.div
                initial={backdropInitial}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={backdropTransition}
                className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
                onClick={sidebar.closeMobile}
              />
              <motion.aside
                initial={panelInitial}
                animate={{ x: 0 }}
                exit={panelExit}
                transition={panelTransition}
                style={{ x: motionValue }}
                {...swipeToDismiss.dragProps}
                className="fixed inset-y-0 start-0 z-50 w-[85vw] max-w-72 bg-background-surface border-e flex flex-col safe-top safe-bottom"
              >
                <div className="flex items-center p-3 border-b border-border-default">
                  <SideBarHeader sidebar={mobileSidebar} />
                </div>
                <div className="flex flex-1 flex-col p-3 gap-y-3 overflow-y-auto hide-scrollbar">
                  <NavigationLinks
                    navigationLinks={mobileNavigationLinks}
                    sidebar={mobileSidebar}
                    onNavigate={sidebar.closeMobile}
                  />
                  <UpgradeReminder upgradeReminder={mobileUpgradeReminder} />
                </div>
                <ClinicSwitcher
                  sidebar={mobileSidebar}
                  clinicSwitcher={clinicSwitcher}
                />
              </motion.aside>
            </>
          )}
        </AnimatePresence>
      </div>
      <div
        className={cn(
          'relative hidden md:flex flex-col h-full bg-background-surface border-e transition-[width] duration-300 group overflow-hidden',
          sidebar.isOpen ? 'w-70' : 'w-17'
        )}
      >
        <div className="flex flex-1 flex-col p-3 gap-y-3 overflow-hidden">
          <SideBarHeader sidebar={sidebar} />
          <GlobalSearch sidebar={sidebar} />
          <div className="flex-1 min-h-0 overflow-y-auto hide-scrollbar">
            <NavigationLinks
              navigationLinks={desktopNavigationLinks}
              sidebar={sidebar}
            />
          </div>
          <UpgradeReminder upgradeReminder={desktopUpgradeReminder} />
        </div>
        <ClinicSwitcher sidebar={sidebar} clinicSwitcher={clinicSwitcher} />
      </div>
    </>
  );
}
