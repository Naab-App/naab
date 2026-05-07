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
import { useTouchScreen } from '@/hooks/common/touch-screen';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/utils/common/cn';

type ProfileMenuAction = 'settings' | 'switchClinic' | 'signOut';

interface ProfileMenuItem {
  key: ProfileMenuAction;
  label: string;
  Icon: typeof GearIcon;
  iconWeight?: 'duotone';
  onClick: () => void;
  isDanger: boolean;
}

interface AppHeaderProfileMenuContentProps {
  userName: string;
  userEmail: string;
  userImage: string | null;
  onSettings: () => void;
  onSwitchClinic?: () => void;
  onSignOut: () => void;
  showSubscriptionEndedPreviewToggle?: boolean;
  subscriptionEndedPreviewEnabled?: boolean;
  onSubscriptionEndedPreviewChange?: (enabled: boolean) => void;
}

export function AppHeaderProfileMenuContent(
  props: AppHeaderProfileMenuContentProps
) {
  const {
    userName,
    userEmail,
    userImage,
    onSettings,
    onSwitchClinic,
    onSignOut
  } = props;
  const { t } = useTranslation();
  const { isMobile, close } = useDynamicPopover();
  const touchScreen = useTouchScreen();
  const [slab, setSlab] = useState<FloatingSlabState | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleSettings = useCallback(() => {
    close();
    onSettings();
  }, [close, onSettings]);

  const handleSwitchClinic = useCallback(() => {
    close();
    onSwitchClinic?.();
  }, [close, onSwitchClinic]);

  const handleSignOut = useCallback(() => {
    close();
    onSignOut();
  }, [close, onSignOut]);

  const handleMouseEnter = useCallback(
    (action: ProfileMenuAction, e: React.MouseEvent<HTMLButtonElement>) => {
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
  const showSlabLayer = !inDrawer && !touchScreen.hasTouchCapability;
  const iconClassName = inDrawer ? 'size-5.5' : 'size-5';
  const switchClinicMenuItem: ProfileMenuItem | null = onSwitchClinic
    ? {
        key: 'switchClinic',
        label: t('switchClinic.modal.title'),
        Icon: BuildingOfficeIcon,
        iconWeight: 'duotone',
        onClick: handleSwitchClinic,
        isDanger: false
      }
    : null;
  const profileMenuItems: ProfileMenuItem[] = [
    {
      key: 'settings',
      label: t('header.settings'),
      Icon: GearIcon,
      iconWeight: 'duotone' as const,
      onClick: handleSettings,
      isDanger: false
    },
    ...(switchClinicMenuItem ? [switchClinicMenuItem] : []),
    {
      key: 'signOut',
      label: t('header.signOut'),
      Icon: SignOutIcon,
      iconWeight: undefined,
      onClick: handleSignOut,
      isDanger: true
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
          name={userName}
          imageUrl={userImage}
          size="lg"
          className="shrink-0"
        />
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <TruncateText
            as="p"
            className="w-fit min-w-0 max-w-48 text-start text-base font-medium text-text-primary"
          >
            {userName}
          </TruncateText>
          <TruncateText
            as="p"
            className="w-fit min-w-0 max-w-48 text-start text-sm text-text-tertiary"
          >
            {userEmail}
          </TruncateText>
        </div>
      </div>
      {props.showSubscriptionEndedPreviewToggle === true ? (
        <div className="flex items-center justify-between gap-3 border-b border-border px-3 py-3">
          <span className="min-w-0 flex-1 text-start text-sm text-text-primary">
            {t('header.subscriptionEndedPreview.label')}
          </span>
          <Switch
            checked={props.subscriptionEndedPreviewEnabled === true}
            onCheckedChange={props.onSubscriptionEndedPreviewChange}
          />
        </div>
      ) : null}
      <div
        ref={containerRef}
        className="relative p-1.5 flex flex-col"
        onMouseLeave={handleMouseLeave}
      >
        <FloatingListSlabLayer
          motionKey="profile-menu-highlight"
          roundedClassName="rounded-lg"
          show={showSlabLayer}
          slab={slab}
        />
        {profileMenuItems.map((item) => {
          const hoverClassName = item.isDanger
            ? 'hover:bg-error/10'
            : 'hover:bg-secondary hover:text-secondary-foreground';
          const Icon = item.Icon;

          return (
            <button
              key={item.key}
              type="button"
              className={cn(
                'relative z-10 flex w-full items-center rounded-lg cursor-pointer transition-colors duration-200',
                item.isDanger ? 'text-error' : 'text-text-primary',
                !item.isDanger &&
                  slab?.itemKey === item.key &&
                  showSlabLayer &&
                  'text-secondary-foreground',
                inDrawer
                  ? cn('gap-3 px-4 py-2.5 text-sm', hoverClassName)
                  : cn(
                      'gap-2.5 px-3 py-2 text-sm',
                      !showSlabLayer && hoverClassName
                    )
              )}
              onClick={item.onClick}
              onMouseEnter={(event) => handleMouseEnter(item.key, event)}
            >
              <Icon className={iconClassName} weight={item.iconWeight} />
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
