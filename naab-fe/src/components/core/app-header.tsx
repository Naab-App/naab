import { memo, useCallback, useState } from 'react';
import { performConvexAuthLogout } from '@/lib/convex/auth-session';
import { useSession } from '@/lib/convex/data/auth';
import {
  CaretLeftIcon,
  CaretRightIcon,
  ListIcon,
  MagnifyingGlassIcon
} from '@phosphor-icons/react';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { AppHeaderNotificationsTrigger } from '@/components/core/app-header-notifications-trigger';
import { AppHeaderProfileMenuContent } from '@/components/core/app-header-profile-menu-content';
import { AppHeaderProfileTrigger } from '@/components/core/app-header-profile-trigger';
import { AppHeaderUpdateTrigger } from '@/components/core/app-header-update-trigger';
import { NotificationsContent } from '@/components/core/notifications-popover/notifications-popover';
import { Button } from '@/components/ui/button';
import {
  DynamicPopover,
  DynamicPopoverContent,
  DynamicPopoverPanel
} from '@/components/ui/dynamic-popover';
import { IconButton } from '@/components/ui/icon-button';
import { Separator } from '@/components/ui/separator';
import { usePermissions } from '@/hooks/common/permissions';
import { useBreadcrumbs } from '@/hooks/core/breadcrumbs';
import { useAppUpdateStore } from '@/stores/app-update';
import { useDialogsStore } from '@/stores/dialogs/store';
import { useUnsavedChangesStore } from '@/stores/unsaved-changes';
import { cn } from '@/utils/common/cn';
import { requestOpenCommandPalette } from '@/utils/core/command-palette-open';

interface AppHeaderProps {
  showNotifications?: boolean;
  showSwitchClinic?: boolean;
  userRoleOverride?: string;
}

interface AppHeaderMobileMenuButtonProps {
  onOpen: () => void;
}

interface AppHeaderActionsProps {
  activePanelId: string | null;
  showNotifications: boolean;
  showSwitchClinic: boolean;
  updateAvailable: boolean;
  userName: string;
  userEmail: string;
  userImage: string | null;
  userColor: string | null | undefined;
  memberRole: string;
  isMemberRoleLoading: boolean;
  onCommandPaletteOpen: () => void;
  onPanelChange: (panelId: string | null) => void;
  onSettings: () => void;
  onSignOut: () => void;
  onSwitchClinic: () => void;
}

const AppHeaderMobileMenuButton = memo(function AppHeaderMobileMenuButton(
  props: AppHeaderMobileMenuButtonProps
) {
  const { t } = useTranslation();

  return (
    <IconButton
      variant="ghost"
      size="equal"
      className="md:hidden"
      onMouseDown={(e) => e.button === 0 && props.onOpen()}
      onKeyDown={(e) =>
        (e.key === 'Enter' || e.key === ' ') &&
        (e.preventDefault(), props.onOpen())
      }
      icon={ListIcon}
      iconProps={{ className: 'size-5', weight: 'regular' }}
      tooltip={t('common.menu')}
    />
  );
});

const AppHeaderBreadcrumbs = memo(function AppHeaderBreadcrumbs() {
  const breadcrumbs = useBreadcrumbs();
  const currentBreadcrumb = breadcrumbs.items[breadcrumbs.items.length - 1];

  return (
    <>
      <nav className="hidden min-w-0 flex-1 items-center gap-x-2 overflow-hidden md:flex">
        {breadcrumbs.items.map((item, index) => {
          const isLastSegment = index === breadcrumbs.items.length - 1;

          return (
            <div
              key={`${item.href}-${index}`}
              className={cn(
                'flex items-center gap-x-1',
                isLastSegment ? 'min-w-0 flex-1' : 'shrink-0'
              )}
            >
              <Button
                variant="link"
                size="link"
                className={cn(
                  'text-sm gap-x-1 rounded-md transition-colors duration-150 no-underline hover:no-underline focus-visible:no-underline',
                  item.isCurrent
                    ? 'max-w-full min-w-0 w-full cursor-default justify-start text-secondary-foreground'
                    : 'shrink-0 text-text-secondary hover:text-secondary-foreground focus-visible:text-secondary-foreground'
                )}
                prefixIcon={item.icon}
                onClick={(e) =>
                  e.button === 0 &&
                  !item.isCurrent &&
                  breadcrumbs.navigate(item.href)
                }
                onKeyDown={(e) =>
                  (e.key === 'Enter' || e.key === ' ') &&
                  !item.isCurrent &&
                  (e.preventDefault(), breadcrumbs.navigate(item.href))
                }
              >
                <TruncateText
                  className={item.isCurrent ? 'min-w-0 flex-1' : undefined}
                >
                  {item.label}
                </TruncateText>
              </Button>
              {index < breadcrumbs.items.length - 1 &&
                (breadcrumbs.direction === 'rtl' ? (
                  <CaretLeftIcon className="size-4 shrink-0 text-text-tertiary" />
                ) : (
                  <CaretRightIcon className="size-4 shrink-0 text-text-tertiary" />
                ))}
            </div>
          );
        })}
      </nav>
      {currentBreadcrumb && (
        <TruncateText className="min-w-0 flex-1 text-sm font-medium text-text-primary md:hidden">
          {currentBreadcrumb.label}
        </TruncateText>
      )}
    </>
  );
});

const AppHeaderActions = memo(function AppHeaderActions(
  props: AppHeaderActionsProps
) {
  const { t } = useTranslation();

  return (
    <DynamicPopover onPanelChange={props.onPanelChange}>
      <div className="flex shrink-0 items-center">
        <IconButton
          variant="ghost"
          size="equal"
          className="size-14 rounded-none hover:bg-primary/5 active:bg-primary/8 p-0 md:hidden"
          onClick={(e) => e.button === 0 && props.onCommandPaletteOpen()}
          onKeyDown={(e) =>
            (e.key === 'Enter' || e.key === ' ') &&
            (e.preventDefault(), props.onCommandPaletteOpen())
          }
          icon={MagnifyingGlassIcon}
          iconProps={{ className: 'size-5', weight: 'regular' }}
          tooltip={t('sidebar.globalSearch.ariaLabel')}
        />
        <Separator
          orientation="vertical"
          containerClassName="self-stretch md:hidden"
        />
        {props.updateAvailable && (
          <>
            <AppHeaderUpdateTrigger />
            <Separator
              orientation="vertical"
              containerClassName="self-stretch"
            />
          </>
        )}
        {props.showNotifications && (
          <>
            <AppHeaderNotificationsTrigger
              isOpen={props.activePanelId === 'notifications'}
            />
            <Separator
              orientation="vertical"
              containerClassName="self-stretch"
            />
          </>
        )}
        {!props.showNotifications && (
          <Separator
            orientation="vertical"
            containerClassName="hidden self-stretch md:block"
          />
        )}
        <AppHeaderProfileTrigger
          userName={props.userName}
          userImage={props.userImage}
          userColor={props.userColor}
          userRole={props.memberRole}
          isUserRoleLoading={props.isMemberRoleLoading}
        />
        <DynamicPopoverContent align="end" sideOffset={0}>
          {props.showNotifications && (
            <DynamicPopoverPanel
              panelId="notifications"
              className="md:w-[350px]"
            >
              {props.activePanelId === 'notifications' ? (
                <NotificationsContent />
              ) : null}
            </DynamicPopoverPanel>
          )}
          <DynamicPopoverPanel
            panelId="profile"
            className="w-72 min-w-72 max-w-72"
          >
            {props.activePanelId === 'profile' ? (
              <AppHeaderProfileMenuContent
                userName={props.userName}
                userEmail={props.userEmail}
                userImage={props.userImage}
                userColor={props.userColor}
                onSettings={props.onSettings}
                onSwitchClinic={
                  props.showSwitchClinic ? props.onSwitchClinic : undefined
                }
                onSignOut={props.onSignOut}
              />
            ) : null}
          </DynamicPopoverPanel>
        </DynamicPopoverContent>
      </div>
    </DynamicPopover>
  );
});

function AppHeaderComponent(props?: AppHeaderProps) {
  const navigate = useNavigate();
  const [activePanelId, setActivePanelId] = useState<string | null>(null);
  const session = useSession();
  const permissions = usePermissions();
  const showNotifications = props?.showNotifications ?? true;
  const showSwitchClinic = props?.showSwitchClinic ?? true;
  const updateAvailable = useAppUpdateStore((state) => state.updateAvailable);
  const user = session.data?.user;
  const memberRole = props?.userRoleOverride ?? permissions.role;
  const isMemberRoleLoading =
    !props?.userRoleOverride &&
    !permissions.isPermissionsReady &&
    memberRole.length === 0;
  const requestAction = useUnsavedChangesStore((state) => state.requestAction);

  const handleSettings = useCallback(() => {
    navigate({ to: '/settings' });
  }, [navigate]);

  const performSignOut = useCallback(() => {
    void performConvexAuthLogout();
  }, []);

  const handleSignOut = useCallback(() => {
    requestAction(performSignOut);
  }, [requestAction, performSignOut]);

  const openFn = useDialogsStore((state) => state.open);
  const handleSwitchClinic = useCallback(() => {
    navigate({ to: '/select-clinic' });
  }, [navigate]);
  const openMobileSidebar = useCallback(
    () => openFn('mobileSidebar'),
    [openFn]
  );
  const openCommandPalette = useCallback(() => {
    requestOpenCommandPalette();
  }, []);

  const handlePanelChange = useCallback((panelId: string | null) => {
    setActivePanelId(panelId);
  }, []);

  const userName = user?.name || user?.email || '?';
  const userEmail = user?.email ?? '';
  const userImage = user?.image ?? null;
  const userColor = permissions.dentistColor;

  return (
    <div className="relative z-30 flex min-w-0 items-center justify-between ps-3 md:ps-6 border-b border-border-default bg-background-base">
      <div className="flex min-w-0 flex-1 items-center gap-x-2 overflow-hidden">
        <AppHeaderMobileMenuButton onOpen={openMobileSidebar} />
        <AppHeaderBreadcrumbs />
      </div>
      <AppHeaderActions
        activePanelId={activePanelId}
        showNotifications={showNotifications}
        showSwitchClinic={showSwitchClinic}
        updateAvailable={updateAvailable}
        userName={userName}
        userEmail={userEmail}
        userImage={userImage}
        userColor={userColor}
        memberRole={memberRole ?? 'member'}
        isMemberRoleLoading={isMemberRoleLoading}
        onCommandPaletteOpen={openCommandPalette}
        onPanelChange={handlePanelChange}
        onSettings={handleSettings}
        onSignOut={handleSignOut}
        onSwitchClinic={handleSwitchClinic}
      />
    </div>
  );
}

export const AppHeader = memo(AppHeaderComponent);
