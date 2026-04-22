import { Suspense, lazy, useCallback, useState } from 'react';
import { performConvexAuthLogout } from '@/lib/convex/auth-session';
import {
  CaretLeftIcon,
  CaretRightIcon,
  ListIcon,
  MagnifyingGlassIcon
} from '@phosphor-icons/react';
import { useQueryClient } from '@/lib/react-query-compat';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { AppHeaderNotificationsTrigger } from '@/components/core/app-header-notifications-trigger';
import { AppHeaderProfileTrigger } from '@/components/core/app-header-profile-trigger';
import { Button } from '@/components/ui/button';
import {
  DynamicPopover,
  DynamicPopoverContent,
  DynamicPopoverPanel
} from '@/components/ui/dynamic-popover';
import { IconButton } from '@/components/ui/icon-button';
import { Separator } from '@/components/ui/separator';
import { usePermissions } from '@/hooks/common/permissions';
import { useSession } from '@/hooks/common/session';
import { useBreadcrumbs } from '@/hooks/core/breadcrumbs';
import { useDialogsStore } from '@/stores/dialogs/store';
import { useNotificationsStore } from '@/stores/notifications';
import { useUnsavedChangesStore } from '@/stores/unsaved-changes';
import { cn } from '@/utils/common/cn';

const LazyNotificationsContent = lazy(() =>
  import('@/components/core/notifications-popover/notifications-popover').then(
    (module) => ({
      default: module.NotificationsContent
    })
  )
);
const LazyAppHeaderProfileMenuContent = lazy(() =>
  import('@/components/core/app-header-profile-menu-content').then(
    (module) => ({
      default: module.AppHeaderProfileMenuContent
    })
  )
);

export function AppHeader() {
  const breadcrumbs = useBreadcrumbs();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activePanelId, setActivePanelId] = useState<string | null>(null);

  const session = useSession();
  const permissions = usePermissions();
  const user = session.data?.user;
  const memberRole = permissions.role;
  const isMemberRoleLoading =
    !permissions.isPermissionsReady && memberRole.length === 0;
  const requestAction = useUnsavedChangesStore((state) => state.requestAction);

  const notificationsOpen = useNotificationsStore((state) => state.open);
  const notificationsClose = useNotificationsStore((state) => state.close);

  const handleSettings = useCallback(() => {
    navigate({ to: '/settings' });
  }, [navigate]);

  const performSignOut = useCallback(() => {
    void performConvexAuthLogout(queryClient);
  }, [queryClient]);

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
  const openCommandPalette = useCallback(
    () => openFn('commandPalette'),
    [openFn]
  );

  const handlePanelChange = useCallback(
    (panelId: string | null) => {
      setActivePanelId(panelId);
      if (panelId === 'notifications') {
        notificationsOpen();
      } else {
        notificationsClose();
      }
    },
    [notificationsOpen, notificationsClose]
  );

  const userName = user?.name || user?.email || '?';
  const userEmail = user?.email ?? '';
  const userImage = user?.image ?? null;
  const currentBreadcrumb = breadcrumbs.items[breadcrumbs.items.length - 1];

  return (
    <div className="relative z-30 flex min-w-0 items-center justify-between ps-3 md:ps-6 border-b border-border-default bg-background-base">
      <div className="flex min-w-0 flex-1 items-center gap-x-2 overflow-hidden">
        <IconButton
          variant="ghost"
          size="equal"
          className="md:hidden"
          onMouseDown={(e) => e.button === 0 && openMobileSidebar()}
          onKeyDown={(e) =>
            (e.key === 'Enter' || e.key === ' ') &&
            (e.preventDefault(), openMobileSidebar())
          }
          icon={ListIcon}
          iconProps={{ className: 'size-5', weight: 'regular' }}
          tooltip={t('common.menu')}
        />
        <nav
          aria-label="Breadcrumb"
          className="hidden min-w-0 flex-1 items-center gap-x-2 overflow-hidden md:flex"
        >
          {breadcrumbs.items.map((item, index) => {
            const isLastSegment = index === breadcrumbs.items.length - 1;

            return (
              <div
                key={item.href}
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
                  aria-current={item.isCurrent ? 'page' : undefined}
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
      </div>
      <DynamicPopover onPanelChange={handlePanelChange}>
        <div className="flex shrink-0 items-center">
          <IconButton
            variant="ghost"
            size="equal"
            className="size-14 rounded-none hover:bg-primary/5 active:bg-primary/8 p-0 md:hidden"
            onClick={(e) => e.button === 0 && openCommandPalette()}
            onKeyDown={(e) =>
              (e.key === 'Enter' || e.key === ' ') &&
              (e.preventDefault(), openCommandPalette())
            }
            icon={MagnifyingGlassIcon}
            iconProps={{ className: 'size-5', weight: 'regular' }}
            tooltip={t('sidebar.globalSearch.ariaLabel')}
          />
          <Separator
            orientation="vertical"
            containerClassName="self-stretch md:hidden"
          />
          <AppHeaderNotificationsTrigger />
          <Separator orientation="vertical" containerClassName="self-stretch" />
          <AppHeaderProfileTrigger
            userName={userName}
            userImage={userImage}
            userRole={memberRole ?? 'member'}
            isUserRoleLoading={isMemberRoleLoading}
          />
          <DynamicPopoverContent align="end" sideOffset={0}>
            <DynamicPopoverPanel
              panelId="notifications"
              className="md:w-[350px]"
            >
              {activePanelId === 'notifications' ? (
                <Suspense fallback={null}>
                  <LazyNotificationsContent />
                </Suspense>
              ) : null}
            </DynamicPopoverPanel>
            <DynamicPopoverPanel
              panelId="profile"
              className="w-72 min-w-72 max-w-72"
            >
              {activePanelId === 'profile' ? (
                <Suspense fallback={null}>
                  <LazyAppHeaderProfileMenuContent
                    userName={userName}
                    userEmail={userEmail}
                    userImage={userImage}
                    onSettings={handleSettings}
                    onSwitchClinic={handleSwitchClinic}
                    onSignOut={handleSignOut}
                  />
                </Suspense>
              ) : null}
            </DynamicPopoverPanel>
          </DynamicPopoverContent>
        </div>
      </DynamicPopover>
    </div>
  );
}
