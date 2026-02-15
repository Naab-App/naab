import { useEffect } from 'react';
import { AnimatePresence, motion, useMotionValue } from 'motion/react';
import { ClinicSwitcher } from '@/components/pages/_app/side-bar/clinic-switcher';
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
import { useNavigationLinks } from '@/hooks/pages/_app/side-bar/navigation-links';
import { useUpgradeReminder } from '@/hooks/pages/_app/side-bar/upgrade-reminder';
import { useSidebar } from '@/hooks/pages/_app/sidebar';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { cn } from '@/utils/common/cn';

const INSTANT_TRANSITION = { duration: 0 };

export function MobileSidebar() {
  const { isMobileOpen, closeMobile } = useSidebar();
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
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isMobileOpen) {
        closeMobile();
      }
    };
    document.addEventListener('keydown', handleEscape);

    return () => document.removeEventListener('keydown', handleEscape);
  }, [isMobileOpen, closeMobile]);

  const navigationLinks = useNavigationLinks({
    sidebar: mobileSidebarHook,
    patientLinks: PATIENT_LINKS,
    clinicLinks: CLINIC_LINKS,
    settingsLinks: SETTINGS_LINKS
  });
  const upgradeReminder = useUpgradeReminder({ sidebar: mobileSidebarHook });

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
              <div className="flex flex-1 flex-col p-3 gap-y-3 overflow-y-auto hide-scrollbar">
                <NavigationLinks
                  navigationLinks={navigationLinks}
                  sidebar={mobileSidebarHook}
                  onNavigate={closeMobile}
                />
                <UpgradeReminder upgradeReminder={upgradeReminder} />
              </div>
              <ClinicSwitcher sidebar={mobileSidebarHook} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
