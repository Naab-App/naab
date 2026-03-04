import { useCallback, useRef, useState } from 'react';
import {
  BuildingOfficeIcon,
  GearIcon,
  SignOutIcon
} from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { UserAvatar } from '@/components/ui/avatar';
import { useInDrawer } from '@/components/ui/drawer';
import { useDynamicPopover } from '@/components/ui/dynamic-popover';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { cn } from '@/utils/common/cn';

interface HighlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface AppHeaderProfileMenuContentProps {
  userName: string;
  userEmail: string;
  userImage: string | null;
  onSettings: () => void;
  onSwitchClinic: () => void;
  onSignOut: () => void;
  onPrefetchSettings?: () => void;
  onPrefetchSignOut?: () => void;
}

export function AppHeaderProfileMenuContent(
  props: AppHeaderProfileMenuContentProps
) {
  const { t } = useTranslation();
  const { isMobile, close } = useDynamicPopover();
  const { isAbove } = useBreakpoint();
  const [highlightRect, setHighlightRect] = useState<HighlightRect | null>(
    null
  );
  const containerRef = useRef<HTMLDivElement>(null);

  const handleSettings = useCallback(() => {
    close();
    props.onSettings();
  }, [close, props]);

  const handleSwitchClinic = useCallback(() => {
    close();
    props.onSwitchClinic();
  }, [close, props]);

  const handleSignOut = useCallback(() => {
    close();
    props.onSignOut();
  }, [close, props]);

  const handleMouseEnter = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      if (!containerRef.current) return;
      const itemRect = e.currentTarget.getBoundingClientRect();
      const containerRect = containerRef.current.getBoundingClientRect();
      setHighlightRect({
        top: itemRect.top - containerRect.top + containerRef.current.scrollTop,
        left:
          itemRect.left - containerRect.left + containerRef.current.scrollLeft,
        width: itemRect.width,
        height: itemRect.height
      });
    },
    []
  );

  const handleMouseLeave = useCallback(() => {
    setHighlightRect(null);
  }, []);

  const inDrawer = useInDrawer();

  return (
    <div className="bg-linear-to-b from-background-overlay via-background-overlay to-background-surface/50">
      {isMobile && !inDrawer && (
        <div className="px-4 py-4 border-b border-border">
          <h3 className="text-base font-semibold text-text-primary">
            {t('header.profile')}
          </h3>
        </div>
      )}
      <div
        className={cn(
          'flex items-center gap-3 px-3 py-3 border-b border-border min-w-0',
          inDrawer && 'pt-0'
        )}
      >
        <UserAvatar
          name={props.userName}
          imageUrl={props.userImage}
          size="lg"
          className="shrink-0"
        />
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <TruncateText
            as="p"
            className="w-fit min-w-0 max-w-full text-start text-base font-medium text-text-primary"
          >
            {props.userName}
          </TruncateText>
          <TruncateText
            as="p"
            className="w-fit min-w-0 max-w-full text-start text-sm text-text-tertiary"
          >
            {props.userEmail}
          </TruncateText>
        </div>
      </div>
      <div
        ref={containerRef}
        className="relative p-1.5 flex flex-col"
        onMouseLeave={handleMouseLeave}
      >
        <AnimatePresence>
          {highlightRect && !inDrawer && isAbove('2xl') && (
            <motion.div
              key="profile-menu-highlight"
              className="pointer-events-none absolute z-0 rounded-lg bg-secondary"
              initial={false}
              animate={{
                x: highlightRect.left,
                y: highlightRect.top,
                width: highlightRect.width,
                height: highlightRect.height,
                opacity: 1
              }}
              exit={{ opacity: 0 }}
              transition={{
                type: 'spring',
                stiffness: 400,
                damping: 25,
                mass: 1,
                opacity: { duration: 0.15 }
              }}
              style={{
                top: 0,
                left: 0
              }}
            />
          )}
        </AnimatePresence>
        <button
          type="button"
          className={cn(
            'relative z-10 flex w-full items-center rounded-lg text-text-primary cursor-pointer',
            inDrawer
              ? 'gap-3 px-4 py-2.5 text-sm hover:bg-secondary transition-colors duration-200'
              : 'gap-2.5 px-3 py-2 text-sm'
          )}
          onClick={handleSettings}
          onPointerEnter={props.onPrefetchSettings}
          onMouseEnter={handleMouseEnter}
        >
          <GearIcon
            className={inDrawer ? 'size-5.5' : 'size-5'}
            weight="duotone"
          />
          {t('header.settings')}
        </button>
        <button
          type="button"
          className={cn(
            'relative z-10 flex w-full items-center rounded-lg text-text-primary cursor-pointer',
            inDrawer
              ? 'gap-3 px-4 py-2.5 text-sm hover:bg-secondary transition-colors duration-200'
              : 'gap-2.5 px-3 py-2 text-sm'
          )}
          onClick={handleSwitchClinic}
          onMouseEnter={handleMouseEnter}
        >
          <BuildingOfficeIcon
            className={inDrawer ? 'size-5.5' : 'size-5'}
            weight="duotone"
          />
          {t('switchClinic.modal.title')}
        </button>
        <button
          type="button"
          className={cn(
            'relative z-10 flex w-full items-center rounded-lg text-error cursor-pointer',
            inDrawer
              ? 'gap-3 px-4 py-2.5 text-sm hover:bg-secondary transition-colors duration-200'
              : 'gap-2.5 px-3 py-2 text-sm'
          )}
          onClick={handleSignOut}
          onPointerEnter={props.onPrefetchSignOut}
          onMouseEnter={handleMouseEnter}
        >
          <SignOutIcon className={inDrawer ? 'size-5.5' : 'size-5'} />
          {t('header.signOut')}
        </button>
      </div>
    </div>
  );
}
