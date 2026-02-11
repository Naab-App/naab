import { Suspense, useCallback, useState } from 'react';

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
import { useTranslation } from 'react-i18next';

import { api } from '@/api';
import { setLoggingOutGlobal } from '@/api/openapi-instance';
import { TruncateText } from '@/components/common';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTrigger
} from '@/components/ui/sheet';
import { useBreakpoint, useSession } from '@/hooks/common';
import { useBreadcrumbs } from '@/hooks/core/breadcrumbs';
import { authClient } from '@/lib/auth-client';
import { useAuthStore } from '@/stores/auth';
import { useDialogsStore } from '@/stores/dialogs';
import { useUnsavedChangesStore } from '@/stores/unsaved-changes';
import { cn } from '@/utils/common';

import { UserAvatar } from '../ui/avatar';
import { Menu, MenuGroup, MenuItem, MenuPopup, MenuTrigger } from '../ui/menu';
import { Separator } from '../ui/separator';
import {
  LazyNotificationsPopover,
  queryOptions as notificationsPopoverQueryOptions,
  preloadNotificationsPopover
} from './notifications-popover/query-options';

export function AppHeader() {
  const breadcrumbs = useBreadcrumbs();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isMobile } = useBreakpoint();

  const session = useSession();
  const memberRoleQuery = api.clinics.hooks.useGetActiveClinicMemberRole();
  const user = session.data?.user;
  const memberRole = memberRoleQuery.data?.role ?? 'member';
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const setLoggingOut = useAuthStore((state) => state.setLoggingOut);
  const requestAction = useUnsavedChangesStore((state) => state.requestAction);

  const handleSettings = () => {
    navigate({ to: '/settings' });
  };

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
  const handleSwitchClinic = () => navigate({ to: '/select-clinic' });
  const openMobileSidebar = () => openFn('mobileSidebar');
  const closeProfileMenu = () => setIsProfileMenuOpen(false);
  const prefetchNotificationsPopover = useCallback(() => {
    void preloadNotificationsPopover();
    void queryClient.prefetchQuery(notificationsPopoverQueryOptions.list());
  }, [queryClient]);

  const userName = user?.name || user?.email || '?';
  const userEmail = user?.email ?? '';
  const userImage = user?.image ?? null;
  const currentBreadcrumb = breadcrumbs.items[breadcrumbs.items.length - 1];

  const profileHeader = (
    <div className="flex items-center gap-3 px-3 py-3 border-b border-border">
      <UserAvatar name={userName} imageUrl={userImage} size="lg" />
      <div className="flex flex-col">
        <TruncateText
          as="p"
          className="text-base font-medium text-text-primary"
        >
          {user?.name || t('settings.profile.noName')}
        </TruncateText>
        <TruncateText as="p" className="text-sm text-text-tertiary max-w-46">
          {userEmail}
        </TruncateText>
      </div>
    </div>
  );
  const desktopMenuContent = (
    <>
      {profileHeader}
      <MenuGroup className="p-1.5">
        <MenuItem className="cursor-pointer" onClick={handleSettings}>
          <GearIcon className="size-5" weight="duotone" />
          {t('header.settings')}
        </MenuItem>
        <MenuItem className="cursor-pointer" onClick={handleSwitchClinic}>
          <BuildingOfficeIcon className="size-5" weight="duotone" />
          {t('switchClinic.modal.title')}
        </MenuItem>
        <MenuItem
          className="cursor-pointer"
          variant="destructive"
          onClick={handleSignOut}
        >
          <SignOutIcon className="size-5" />
          {t('header.signOut')}
        </MenuItem>
      </MenuGroup>
    </>
  );
  const mobileMenuContent = (
    <>
      <div className="flex items-center justify-between px-4 py-4 border-b border-border">
        <h3 className="text-base font-semibold text-text-primary">
          {t('header.profile')}
        </h3>
        <SheetClose asChild>
          <Button
            variant="ghost"
            size="equal"
            className="size-8"
            aria-label={t('common.close')}
          >
            <XIcon className="size-5 text-text-secondary" weight="bold" />
          </Button>
        </SheetClose>
      </div>
      {profileHeader}
      <div className="p-2">
        <Button
          variant="ghost"
          size="md"
          className="w-full justify-start gap-2.5 px-3"
          prefixIcon={GearIcon}
          onClick={() => {
            closeProfileMenu();
            handleSettings();
          }}
        >
          {t('header.settings')}
        </Button>
        <Button
          variant="ghost"
          size="md"
          className="w-full justify-start gap-2.5 px-3"
          prefixIcon={BuildingOfficeIcon}
          onClick={() => {
            closeProfileMenu();
            handleSwitchClinic();
          }}
        >
          {t('switchClinic.modal.title')}
        </Button>
        <Button
          variant="ghost"
          size="md"
          className="w-full justify-start gap-2.5 px-3 text-error hover:text-error"
          prefixIcon={SignOutIcon}
          prefixIconProps={{ weight: 'regular' }}
          onClick={() => {
            closeProfileMenu();
            handleSignOut();
          }}
        >
          {t('header.signOut')}
        </Button>
      </div>
    </>
  );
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
      <div className="flex items-center">
        <div
          onPointerEnter={prefetchNotificationsPopover}
          onFocusCapture={prefetchNotificationsPopover}
        >
          <Suspense
            fallback={
              <Button
                className="size-16 hover:bg-primary/5 rounded-none active:bg-primary/8 p-0"
                variant="ghost"
                size="equal"
                aria-label={t('common.tooltips.notifications')}
              >
                <BellIcon className="size-6 text-text-secondary" />
              </Button>
            }
          >
            <LazyNotificationsPopover />
          </Suspense>
        </div>
        <Separator orientation="vertical" containerClassName="h-12 md:h-16" />
        {isMobile ? (
          <Sheet open={isProfileMenuOpen} onOpenChange={setIsProfileMenuOpen}>
            <SheetTrigger asChild>
              <Button
                className="h-12 p-0 hover:bg-primary/5 rounded-none active:bg-primary/8 px-2.5 flex items-center gap-2 cursor-pointer outline-none"
                variant="ghost"
                size="equal"
              >
                <UserAvatar name={userName} imageUrl={userImage} size="sm" />
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="p-0" showCloseButton={false}>
              {mobileMenuContent}
            </SheetContent>
          </Sheet>
        ) : (
          <Menu>
            <MenuTrigger
              className="h-14 md:h-16 p-0 hover:bg-primary/5 rounded-none active:bg-primary/8 px-3 md:ps-3 md:pe-5 flex items-center gap-2 cursor-pointer outline-none"
              render={<button type="button" />}
            >
              <UserAvatar name={userName} imageUrl={userImage} size="md" />
              <div className="hidden md:flex flex-col items-start max-w-32">
                <TruncateText
                  as="p"
                  className="text-sm group-hover:text-primary duration-200 transition-colors"
                >
                  {user?.name || t('settings.profile.noName')}
                </TruncateText>
                <TruncateText
                  as="p"
                  className="text-xs text-text-tertiary group-hover:text-text-secondary duration-200 transition-colors"
                >
                  {t(`settings.profile.roles.${memberRole}`, memberRole)}
                </TruncateText>
              </div>
              <CaretDownIcon className="hidden md:block size-4.5 text-text-tertiary ms-1.5 group-hover:text-text-secondary duration-200 transition-colors" />
            </MenuTrigger>
            <MenuPopup
              align="end"
              className="w-72 p-0 overflow-hidden bg-linear-to-b from-background-overlay via-background-overlay to-background-surface/50"
            >
              {desktopMenuContent}
            </MenuPopup>
          </Menu>
        )}
      </div>
    </div>
  );
}
