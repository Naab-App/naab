import { Suspense, useCallback } from 'react';

import {
  BellIcon,
  BuildingOfficeIcon,
  CaretDownIcon,
  CaretLeftIcon,
  CaretRightIcon,
  GearIcon,
  ListIcon,
  SignOutIcon,
  XIcon
} from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';

import { api } from '@/api';
import { setLoggingOutGlobal } from '@/api/openapi-instance';
import { TruncateText } from '@/components/common';
import { Button } from '@/components/ui/button';
import {
  DynamicPopover,
  DynamicPopoverClose,
  DynamicPopoverContent,
  DynamicPopoverPanel,
  useDynamicPopover,
  useDynamicPopoverTrigger
} from '@/components/ui/dynamic-popover';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { useSession } from '@/hooks/common';
import { usePrefetchRoute } from '@/hooks/common/use-prefetch-route';
import { useBreadcrumbs } from '@/hooks/core/breadcrumbs';
import { authClient } from '@/lib/auth-client';
import { useAuthStore } from '@/stores/auth';
import { useDialogsStore } from '@/stores/dialogs';
import { useNotificationsStore } from '@/stores/notifications';
import { useUnsavedChangesStore } from '@/stores/unsaved-changes';
import { cn } from '@/utils/common';

import { UserAvatar } from '../ui/avatar';
import { Separator } from '../ui/separator';
import {
  LazyNotificationsContent,
  queryOptions as notificationsPopoverQueryOptions,
  preloadNotificationsPopover
} from './notifications-popover/query-options';

function NotificationsLoadingFallback() {
  return (
    <div className="flex flex-col items-center justify-center py-10 px-6 gap-2">
      <div className="size-8 animate-spin rounded-full border-2 border-border-default border-t-primary" />
    </div>
  );
}

function NotificationsTrigger() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const hasNewNotification = useNotificationsStore(
    (state) => state.hasNewNotification
  );
  const setHasNewNotification = useNotificationsStore(
    (state) => state.setHasNewNotification
  );
  const { data: notificationsData } =
    api.notifications.hooks.useGetNotifications(
      notificationsPopoverQueryOptions.listParams
    );
  const unreadCount = notificationsData?.unreadCount ?? 0;

  const { ref, toggle, triggerProps } = useDynamicPopoverTrigger(
    'notifications',
    0
  );

  const handleBellAnimationComplete = useCallback(() => {
    setHasNewNotification(false);
  }, [setHasNewNotification]);

  const prefetchNotifications = useCallback(() => {
    void preloadNotificationsPopover();
    void queryClient.prefetchQuery(notificationsPopoverQueryOptions.list());
  }, [queryClient]);

  return (
    <div
      onPointerEnter={prefetchNotifications}
      onFocusCapture={prefetchNotifications}
    >
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                ref={ref as React.RefObject<HTMLButtonElement>}
                className="size-14 md:size-16 hover:bg-primary/5 rounded-none active:bg-primary/8 p-0 relative"
                variant="ghost"
                size="equal"
                aria-label={t('common.tooltips.notifications')}
                onClick={toggle}
                {...triggerProps}
              />
            }
          >
            <motion.div
              animate={
                hasNewNotification
                  ? { rotate: [0, -10, 10, -6, 6, 0] }
                  : { rotate: 0 }
              }
              transition={{ duration: 0.6, ease: 'easeInOut' }}
              onAnimationComplete={handleBellAnimationComplete}
            >
              <BellIcon className="size-6 text-text-secondary" />
            </motion.div>
            {unreadCount > 0 && (
              <span className="absolute top-3 md:top-3.5 end-3 md:end-3.5 flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </TooltipTrigger>
          <TooltipContent>{t('common.tooltips.notifications')}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}

interface ProfileTriggerProps {
  userName: string;
  userImage: string | null;
  userRole: string;
}

function ProfileTrigger(props: ProfileTriggerProps) {
  const { t } = useTranslation();
  const { ref, toggle, triggerProps } = useDynamicPopoverTrigger('profile', 1);

  return (
    <button
      ref={ref as React.RefObject<HTMLButtonElement>}
      type="button"
      className="h-14 md:h-16 p-0 hover:bg-primary/5 rounded-none active:bg-primary/8 px-2.5 md:ps-3 md:pe-5 flex items-center gap-2 cursor-pointer outline-none group"
      onClick={toggle}
      {...triggerProps}
    >
      <UserAvatar
        name={props.userName}
        imageUrl={props.userImage}
        size="md"
      />
      <div className="hidden md:flex flex-col items-start max-w-32">
        <TruncateText
          as="p"
          className="text-sm group-hover:text-primary duration-200 transition-colors"
        >
          {props.userName || t('settings.profile.noName')}
        </TruncateText>
        <TruncateText
          as="p"
          className="text-xs text-text-tertiary group-hover:text-text-secondary duration-200 transition-colors"
        >
          {t(`settings.profile.roles.${props.userRole}`, props.userRole)}
        </TruncateText>
      </div>
      <CaretDownIcon className="hidden md:block size-4.5 text-text-tertiary ms-1.5 group-hover:text-text-secondary duration-200 transition-colors" />
    </button>
  );
}

interface ProfileMenuContentProps {
  userName: string;
  userEmail: string;
  userImage: string | null;
  onSettings: () => void;
  onSwitchClinic: () => void;
  onSignOut: () => void;
  onPrefetchSettings?: () => void;
}

function ProfileMenuContent(props: ProfileMenuContentProps) {
  const { t } = useTranslation();
  const { isMobile, close } = useDynamicPopover();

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

  return (
    <div className="bg-linear-to-b from-background-overlay via-background-overlay to-background-surface/50">
      {isMobile && (
        <div className="flex items-center justify-between px-4 py-4 border-b border-border">
          <h3 className="text-base font-semibold text-text-primary">
            {t('header.profile')}
          </h3>
          <DynamicPopoverClose asChild>
            <Button
              variant="ghost"
              size="equal"
              className="size-8"
              aria-label={t('common.close')}
            >
              <XIcon className="size-5 text-text-secondary" weight="bold" />
            </Button>
          </DynamicPopoverClose>
        </div>
      )}
      <div className="flex items-center gap-3 px-3 py-3 border-b border-border">
        <UserAvatar
          name={props.userName}
          imageUrl={props.userImage}
          size="lg"
        />
        <div className="flex flex-col">
          <TruncateText
            as="p"
            className="text-base font-medium text-text-primary"
          >
            {props.userName}
          </TruncateText>
          <TruncateText
            as="p"
            className="text-sm text-text-tertiary max-w-46"
          >
            {props.userEmail}
          </TruncateText>
        </div>
      </div>
      <div className="p-1.5 flex flex-col">
        <button
          type="button"
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-text-primary hover:bg-secondary transition-colors duration-200 cursor-pointer"
          onClick={handleSettings}
          onPointerEnter={props.onPrefetchSettings}
        >
          <GearIcon className="size-5" weight="duotone" />
          {t('header.settings')}
        </button>
        <button
          type="button"
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-text-primary hover:bg-secondary transition-colors duration-200 cursor-pointer"
          onClick={handleSwitchClinic}
        >
          <BuildingOfficeIcon className="size-5" weight="duotone" />
          {t('switchClinic.modal.title')}
        </button>
        <button
          type="button"
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-error hover:bg-secondary transition-colors duration-200 cursor-pointer"
          onClick={handleSignOut}
        >
          <SignOutIcon className="size-5" />
          {t('header.signOut')}
        </button>
      </div>
    </div>
  );
}

export function AppHeader() {
  const breadcrumbs = useBreadcrumbs();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const prefetchRoute = usePrefetchRoute();

  const session = useSession();
  const memberRoleQuery = api.clinics.hooks.useGetActiveClinicMemberRole();
  const user = session.data?.user;
  const memberRole = memberRoleQuery.data?.role ?? 'member';
  const setLoggingOut = useAuthStore((state) => state.setLoggingOut);
  const requestAction = useUnsavedChangesStore((state) => state.requestAction);

  const notificationsOpen = useNotificationsStore((state) => state.open);
  const notificationsClose = useNotificationsStore((state) => state.close);

  const handleSettings = useCallback(() => {
    navigate({ to: '/settings' });
  }, [navigate]);

  const performSignOut = useCallback(async () => {
    setLoggingOutGlobal(true);
    setLoggingOut(true);
    try {
      await authClient.signOut();
    } catch (error) {
      console.error('Sign-out error:', error);
    }
    await queryClient.cancelQueries();
    queryClient.clear();
    navigate({ to: '/sign-in', replace: true });
  }, [navigate, queryClient, setLoggingOut]);

  const handleSignOut = useCallback(() => {
    requestAction(performSignOut);
  }, [requestAction, performSignOut]);

  const openFn = useDialogsStore((state) => state.open);
  const handleSwitchClinic = useCallback(
    () => navigate({ to: '/select-clinic' }),
    [navigate]
  );
  const openMobileSidebar = useCallback(
    () => openFn('mobileSidebar'),
    [openFn]
  );

  const handlePanelChange = useCallback(
    (panelId: string | null) => {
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
    <div className="flex items-center justify-between ps-3 md:ps-6 border-b border-border-default bg-background-base">
      <div className="flex items-center gap-x-2">
        <Button
          variant="ghost"
          size="equal"
          className="md:hidden"
          onClick={openMobileSidebar}
          prefixIcon={ListIcon}
          prefixIconProps={{ className: 'size-5', weight: 'regular' }}
          aria-label={t('common.menu')}
        />
        <nav
          aria-label="Breadcrumb"
          className="hidden md:flex items-center gap-x-2"
        >
          {breadcrumbs.items.map((item, index) => (
            <div key={item.href} className="flex items-center gap-x-2">
              <Button
                variant="link"
                size="link"
                className={cn(
                  'text-sm text-text-secondary gap-x-1',
                  item.isCurrent && 'text-secondary-foreground cursor-default'
                )}
                prefixIcon={item.icon}
                onClick={() => breadcrumbs.navigate(item.href)}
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
                <TruncateText className="max-w-48" title={item.label}>
                  {item.label}
                </TruncateText>
              </Button>
              {index < breadcrumbs.items.length - 1 &&
                (breadcrumbs.direction === 'rtl' ? (
                  <CaretLeftIcon className="size-4 text-text-tertiary" />
                ) : (
                  <CaretRightIcon className="size-4 text-text-tertiary" />
                ))}
            </div>
          ))}
        </nav>
        {currentBreadcrumb && (
          <TruncateText className="md:hidden text-sm font-medium text-text-primary max-w-[150px]">
            {currentBreadcrumb.label}
          </TruncateText>
        )}
      </div>
      <DynamicPopover onPanelChange={handlePanelChange}>
        <div className="flex items-center">
          <NotificationsTrigger />
          <Separator
            orientation="vertical"
            containerClassName="h-12 md:h-16"
          />
          <ProfileTrigger
            userName={userName}
            userImage={userImage}
            userRole={memberRole}
          />
          <DynamicPopoverContent align="end" sideOffset={0}>
            <DynamicPopoverPanel
              panelId="notifications"
              className="md:w-[350px]"
            >
              <Suspense fallback={<NotificationsLoadingFallback />}>
                <LazyNotificationsContent />
              </Suspense>
            </DynamicPopoverPanel>
            <DynamicPopoverPanel panelId="profile" className="w-72">
              <ProfileMenuContent
                userName={userName}
                userEmail={userEmail}
                userImage={userImage}
                onSettings={handleSettings}
                onSwitchClinic={handleSwitchClinic}
                onSignOut={handleSignOut}
                onPrefetchSettings={() => prefetchRoute('/settings')}
              />
            </DynamicPopoverPanel>
          </DynamicPopoverContent>
        </div>
      </DynamicPopover>
    </div>
  );
}
