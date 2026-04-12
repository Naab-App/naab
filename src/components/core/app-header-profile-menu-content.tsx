import { useCallback, useRef, useState } from 'react';
import {
  BuildingOfficeIcon,
  GearIcon,
  SignOutIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { UserAvatar } from '@/components/ui/avatar';
import { useInDrawer } from '@/components/ui/drawer';
import { useDynamicPopover } from '@/components/ui/dynamic-popover';
import {
  FloatingListSlabLayer,
  type FloatingSlabState,
  getFloatingSlabLayout
} from '@/components/ui/floating-list-slab';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { cn } from '@/utils/common/cn';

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
  const [slab, setSlab] = useState<FloatingSlabState | null>(null);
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
    (
      action: 'settings' | 'switchClinic' | 'signOut',
      e: React.MouseEvent<HTMLButtonElement>
    ) => {
      if (!containerRef.current) return;
      setSlab({
        layout: getFloatingSlabLayout(e.currentTarget, containerRef.current),
        itemKey: action,
        variant: action === 'signOut' ? 'error' : 'default'
      });
    },
    []
  );

  const handleMouseLeave = useCallback(() => {
    setSlab(null);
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
            className="w-fit min-w-0 text-start text-base font-medium text-text-primary"
          >
            {props.userName}
          </TruncateText>
          <TruncateText
            as="p"
            className="w-fit min-w-0 text-start text-sm text-text-tertiary"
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
        <FloatingListSlabLayer
          motionKey="profile-menu-highlight"
          roundedClassName="rounded-lg"
          show={!inDrawer && isAbove('2xl')}
          slab={slab}
        />
        <button
          type="button"
          className={cn(
            'relative z-10 flex w-full items-center rounded-lg text-text-primary cursor-pointer transition-colors duration-200',
            slab?.itemKey === 'settings' &&
              !inDrawer &&
              'text-secondary-foreground',
            inDrawer
              ? 'gap-3 px-4 py-2.5 text-sm hover:bg-secondary hover:text-secondary-foreground'
              : cn(
                  'gap-2.5 px-3 py-2 text-sm',
                  !isAbove('2xl') && 'hover:bg-secondary hover:text-secondary-foreground'
                )
          )}
          onClick={handleSettings}
          onPointerEnter={props.onPrefetchSettings}
          onMouseEnter={(event) => handleMouseEnter('settings', event)}
        >
          <GearIcon
            className={cn(inDrawer ? 'size-5.5' : 'size-5')}
            weight="duotone"
          />
          {t('header.settings')}
        </button>
        <button
          type="button"
          className={cn(
            'relative z-10 flex w-full items-center rounded-lg text-text-primary cursor-pointer transition-colors duration-200',
            slab?.itemKey === 'switchClinic' &&
              !inDrawer &&
              'text-secondary-foreground',
            inDrawer
              ? 'gap-3 px-4 py-2.5 text-sm hover:bg-secondary hover:text-secondary-foreground'
              : cn(
                  'gap-2.5 px-3 py-2 text-sm',
                  !isAbove('2xl') && 'hover:bg-secondary hover:text-secondary-foreground'
                )
          )}
          onClick={handleSwitchClinic}
          onMouseEnter={(event) => handleMouseEnter('switchClinic', event)}
        >
          <BuildingOfficeIcon
            className={cn(inDrawer ? 'size-5.5' : 'size-5')}
            weight="duotone"
          />
          {t('switchClinic.modal.title')}
        </button>
        <button
          type="button"
          className={cn(
            'relative z-10 flex w-full items-center rounded-lg text-error cursor-pointer transition-colors duration-200',
            inDrawer
              ? 'gap-3 px-4 py-2.5 text-sm hover:bg-error/10'
              : cn(
                  'gap-2.5 px-3 py-2 text-sm',
                  !isAbove('2xl') && 'hover:bg-error/10'
                )
          )}
          onClick={handleSignOut}
          onPointerEnter={props.onPrefetchSignOut}
          onMouseEnter={(event) => handleMouseEnter('signOut', event)}
        >
          <SignOutIcon
            className={cn(inDrawer ? 'size-5.5' : 'size-5')}
          />
          {t('header.signOut')}
        </button>
      </div>
    </div>
  );
}
