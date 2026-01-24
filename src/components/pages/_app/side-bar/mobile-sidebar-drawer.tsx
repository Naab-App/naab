import { useEffect } from 'react';

import { XIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

import { ClinicSwitcher } from './clinic-switcher';
import { GlobalSearch } from './global-search';
import { NavigationLinks } from './navigation-links/navigation-links';
import { SideBarHeader } from './sidebar-header';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { useDirection } from '@/hooks/common';
import { useMobileSidebarStore } from '@/stores/mobile-sidebar';
import { cn } from '@/utils/common';

interface MobileSidebarDrawerProps {
  className?: string;
}

const SIDEBAR_HOOK_MOBILE = {
  isOpen: true,
  toggleOpen: () => {}
};

export function MobileSidebarDrawer(props: MobileSidebarDrawerProps) {
  const { t } = useTranslation();
  const direction = useDirection();
  const isOpen = useMobileSidebarStore((state) => state.isOpen);
  const close = useMobileSidebarStore((state) => state.close);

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
              className={cn(
                'fixed inset-y-0 start-0 z-50 w-[85vw] max-w-72 bg-background-surface border-e flex flex-col safe-top safe-bottom'
              )}
            >
              <div className="flex items-center justify-between p-3 border-b border-border-default">
                <div className="flex items-center gap-2">
                  <SideBarHeader sidebar={SIDEBAR_HOOK_MOBILE} />
                </div>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <Button
                          variant="ghost"
                          size="equal"
                          onClick={close}
                          prefixIcon={XIcon}
                          prefixIconProps={{ className: 'size-5' }}
                          aria-label={t('common.tooltips.closeMenu')}
                        />
                      }
                    />
                    <TooltipContent>
                      {t('common.tooltips.closeMenu')}
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <div className="flex flex-1 flex-col p-3 gap-y-3 overflow-y-auto">
                <GlobalSearch sidebar={SIDEBAR_HOOK_MOBILE} />
                <NavigationLinks
                  sidebar={SIDEBAR_HOOK_MOBILE}
                  onNavigate={close}
                />
              </div>
              <ClinicSwitcher sidebar={SIDEBAR_HOOK_MOBILE} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
