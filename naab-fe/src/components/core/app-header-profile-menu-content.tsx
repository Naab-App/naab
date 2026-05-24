import { useRef, useState } from 'react';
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
import { useTouchScreen } from '@/hooks/common/touch-screen';
import { cn } from '@/utils/common/cn';

interface ProfileMenuItem {
  key: string;
  label: string;
  Icon: typeof GearIcon;
  iconWeight?: 'duotone';
  onClick: () => void;
  isSignOut?: boolean;
}

interface AppHeaderProfileMenuContentProps {
  userName: string;
  userEmail: string;
  userImage: string | null;
  userColor?: string | null;
  onSettings: () => void;
  onSwitchClinic?: () => void;
  onSignOut: () => void;
}

export function AppHeaderProfileMenuContent(
  props: AppHeaderProfileMenuContentProps
) {
  const { t } = useTranslation();
  const { isMobile, close } = useDynamicPopover();
  const touchScreen = useTouchScreen();
  const inDrawer = useInDrawer();
  const showSlabLayer = !inDrawer && !touchScreen.hasTouchCapability;
  const [slab, setSlab] = useState<FloatingSlabState | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const iconClassName = inDrawer ? 'size-5.5' : 'size-5';

  const runMenuAction = (action: () => void) => {
    close();
    action();
  };

  const profileMenuItems: ProfileMenuItem[] = [
    {
      key: 'settings',
      label: t('header.settings'),
      Icon: GearIcon,
      iconWeight: 'duotone',
      onClick: () => runMenuAction(props.onSettings)
    },
    ...(props.onSwitchClinic
      ? [
          {
            key: 'switchClinic',
            label: t('switchClinic.modal.title'),
            Icon: BuildingOfficeIcon,
            iconWeight: 'duotone' as const,
            onClick: () => runMenuAction(props.onSwitchClinic)
          }
        ]
      : []),
    {
      key: 'signOut',
      label: t('header.signOut'),
      Icon: SignOutIcon,
      isSignOut: true,
      onClick: () => runMenuAction(props.onSignOut)
    }
  ];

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
          color={props.userColor}
          size="lg"
          className="shrink-0"
        />
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <TruncateText
            as="p"
            className="w-fit min-w-0 max-w-48 text-start text-base font-medium text-text-primary"
          >
            {props.userName}
          </TruncateText>
          <TruncateText
            as="p"
            className="w-fit min-w-0 max-w-48 text-start text-sm text-text-tertiary"
          >
            {props.userEmail}
          </TruncateText>
        </div>
      </div>
      <div
        ref={containerRef}
        className="relative p-1.5 flex flex-col"
        onMouseLeave={() => setSlab(null)}
      >
        <FloatingListSlabLayer
          motionKey="profile-menu-highlight"
          roundedClassName="rounded-lg"
          show={showSlabLayer}
          slab={slab}
        />
        {profileMenuItems.map((item) => {
          const hoverClassName = item.isSignOut
            ? 'hover:bg-error/10'
            : 'hover:bg-secondary hover:text-secondary-foreground';

          return (
            <button
              key={item.key}
              type="button"
              className={cn(
                'relative z-10 flex w-full items-center rounded-lg cursor-pointer transition-colors duration-200',
                item.isSignOut ? 'text-error' : 'text-text-primary',
                !item.isSignOut &&
                  showSlabLayer &&
                  slab?.itemKey === item.key &&
                  'text-secondary-foreground',
                inDrawer
                  ? cn('gap-3 px-4 py-2.5 text-sm', hoverClassName)
                  : cn(
                      'gap-2.5 px-3 py-2 text-sm',
                      !showSlabLayer && hoverClassName
                    )
              )}
              onClick={item.onClick}
              onMouseEnter={
                showSlabLayer
                  ? (event) => {
                      if (!containerRef.current) return;
                      setSlab({
                        layout: getFloatingSlabLayout(
                          event.currentTarget,
                          containerRef.current
                        ),
                        itemKey: item.key,
                        variant: item.isSignOut ? 'error' : 'default'
                      });
                    }
                  : undefined
              }
            >
              <item.Icon className={iconClassName} weight={item.iconWeight} />
              <TruncateText className="min-w-0 flex-1 text-start text-inherit">
                {item.label}
              </TruncateText>
            </button>
          );
        })}
      </div>
    </div>
  );
}
