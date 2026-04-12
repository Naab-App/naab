import { useCallback } from 'react';
import { api, setLoggingOutGlobal } from '@/api';
import { authClient } from '@/lib/auth-client';
import { clearPersistedQueryCache } from '@/lib/logout';
import {
  CaretLeftIcon,
  CaretRightIcon,
  ListIcon,
  MagnifyingGlassIcon
} from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { AppHeaderNotificationsTrigger } from '@/components/core/app-header-notifications-trigger';
import { AppHeaderProfileMenuContent } from '@/components/core/app-header-profile-menu-content';
import { AppHeaderProfileTrigger } from '@/components/core/app-header-profile-trigger';
import { NotificationsContent } from '@/components/core/notifications-popover/notifications-popover';
import { Button } from '@/components/ui/button';
import {
  DynamicPopover,
  DynamicPopoverContent,
  DynamicPopoverPanel
} from '@/components/ui/dynamic-popover';
import { IconButton } from '@/components/ui/icon-button';
import { Separator } from '@/components/ui/separator';
import { usePrefetchRoute } from '@/hooks/common/use-prefetch-route';
import { useSession } from '@/hooks/common/use-session';
import { useBreadcrumbs } from '@/hooks/core/breadcrumbs';
import { useAuthStore } from '@/stores/auth';
import { useDialogsStore } from '@/stores/dialogs/store';
import { useNotificationsStore } from '@/stores/notifications';
import { useUnsavedChangesStore } from '@/stores/unsaved-changes';
import { cn } from '@/utils/common/cn';

export function AppHeader() {
  const breadcrumbs = useBreadcrumbs();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const prefetchRoute = usePrefetchRoute();

  const session = useSession();
  const memberRoleQuery = api.clinics.hooks.useGetActiveClinicMemberRole();
  const user = session.data?.user;
  const memberRole = memberRoleQuery.data?.role;
  const isMemberRoleLoading = memberRoleQuery.isLoading && !memberRole;
  const setLoggingOut = useAuthStore((state) => state.setLoggingOut);
  const requestAction = useUnsavedChangesStore((state) => state.requestAction);

  const notificationsOpen = useNotificationsStore((state) => state.open);
  const notificationsClose = useNotificationsStore((state) => state.close);

  const handleSettings = useCallback(() => {
    prefetchRoute('/settings');
    navigate({ to: '/settings' });
  }, [navigate, prefetchRoute]);

  const performSignOut = useCallback(() => {
    setLoggingOutGlobal(true);
    setLoggingOut(true);
    queryClient.cancelQueries();
    queryClient.clear();
    try {
      clearPersistedQueryCache();
    } catch {
      void 0;
    }
    navigate({ to: '/sign-in', replace: true });
    authClient.signOut().catch(() => undefined);
  }, [navigate, queryClient, setLoggingOut]);

  const handleSignOut = useCallback(() => {
    requestAction(performSignOut);
  }, [requestAction, performSignOut]);

  const openFn = useDialogsStore((state) => state.open);
  const handleSwitchClinic = useCallback(
    () => {
      prefetchRoute('/select-clinic');
      navigate({ to: '/select-clinic' });
    },
    [navigate, prefetchRoute]
  );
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
      if (panelId === 'notifications') {
        notificationsOpen();
      } else {
        notificationsClose();
      }
      if (panelId === 'profile') {
        prefetchRoute('/sign-in');
      }
    },
    [notificationsOpen, notificationsClose, prefetchRoute]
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
                    'text-sm gap-x-1 rounded-md transition-colors duration-150',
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
                  onPointerEnter={
                    item.isCurrent
                      ? undefined
                      : () => breadcrumbs.prefetch(item.href)
                  }
                  onFocusCapture={
                    item.isCurrent
                      ? undefined
                      : () => breadcrumbs.prefetch(item.href)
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
              <NotificationsContent />
            </DynamicPopoverPanel>
            <DynamicPopoverPanel
              panelId="profile"
              className="w-72 min-w-72 max-w-72"
            >
              <AppHeaderProfileMenuContent
                userName={userName}
                userEmail={userEmail}
                userImage={userImage}
                onSettings={handleSettings}
                onSwitchClinic={handleSwitchClinic}
                onSignOut={handleSignOut}
                onPrefetchSettings={() => prefetchRoute('/settings')}
                onPrefetchSignOut={() => prefetchRoute('/sign-in')}
              />
            </DynamicPopoverPanel>
          </DynamicPopoverContent>
        </div>
      </DynamicPopover>
    </div>
  );
}
