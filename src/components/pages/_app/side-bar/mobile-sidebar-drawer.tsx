import { useCallback, useEffect } from 'react';

import { AnimatePresence, motion, useMotionValue } from 'framer-motion';

import { ClinicSwitcher } from './clinic-switcher';
import { GlobalSearch } from './global-search';
import { NavigationLinks } from './navigation-links/navigation-links';
import { SideBarHeader } from './sidebar-header';
import { UpgradeReminder } from './upgrade-reminder';
import { useDirection, useSwipeToDismiss } from '@/hooks/common';
import { useDialogsStore } from '@/stores/dialogs';
import { cn } from '@/utils/common';

interface MobileSidebarDrawerProps {
  className?: string;
}

export function MobileSidebarDrawer(props: MobileSidebarDrawerProps) {
  const direction = useDirection();
  const isOpen = useDialogsStore((state) => state.isOpen('mobileSidebar'));
  const closeFn = useDialogsStore((state) => state.close);
  const close = useCallback(() => closeFn('mobileSidebar'), [closeFn]);

  const sidebarHook = {
    isOpen: true,
    toggleOpen: close
  };

  const swipeDirection = direction === 'rtl' ? 'right' : 'left';
  const motionValue = useMotionValue(0);
  const { dragProps } = useSwipeToDismiss({
    direction: swipeDirection,
    onDismiss: close
  });

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        close();
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, close]);

  const translateX = direction === 'rtl' ? '100%' : '-100%';

  return (
    <div className={props.className}>
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
              onClick={close}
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
                <SideBarHeader sidebar={sidebarHook} />
              </div>
              <div className="flex flex-1 flex-col p-3 gap-y-3 overflow-y-auto">
                <GlobalSearch sidebar={sidebarHook} />
                <NavigationLinks
                  sidebar={sidebarHook}
                  onNavigate={close}
                />
                <UpgradeReminder sidebar={sidebarHook} />
              </div>
              <ClinicSwitcher sidebar={sidebarHook} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
