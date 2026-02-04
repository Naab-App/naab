import { useCallback, useState } from 'react';

import { setLoggingOutGlobal } from '@/api/openapi-instance';
import { authClient } from '@/lib/auth-client';
import {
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

import { UserAvatar } from '../ui/avatar';
import { Menu, MenuGroup, MenuItem, MenuPopup, MenuTrigger } from '../ui/menu';
import { Separator } from '../ui/separator';
import { NotificationsPopover } from './notifications-popover';
import { TruncateText } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent } from '@/components/ui/dialog';
import { useBreakpoint } from '@/hooks/common';
import { useBreadcrumbs } from '@/hooks/core/breadcrumbs';
import { useProfile } from '@/hooks/pages/_app/settings/profile';
import { useAuthStore } from '@/stores/auth';
import { useDialogsStore } from '@/stores/dialogs';
import { useUnsavedChangesStore } from '@/stores/unsaved-changes';
import { cn } from '@/utils/common';

export function AppHeader() {
  const breadcrumbs = useBreadcrumbs();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isMobile } = useBreakpoint();

  const profile = useProfile();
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

  const userName = profile.profileData.name || profile.profileData.email || '?';
  const userEmail = profile.profileData.email || '';
  const currentBreadcrumb = breadcrumbs.items[breadcrumbs.items.length - 1];

  const profileHeader = (
    <div className="flex items-center gap-3 px-3 py-3 border-b border-border">
      <UserAvatar
        name={userName}
        imageUrl={profile.profileData.image}
        size="lg"
      />
      <div className="flex flex-col min-w-0">
        <TruncateText
          as="p"
          className="text-base font-medium text-text-primary"
        >
          {profile.profileData.name || t('settings.profile.noName')}
        </TruncateText>
        <TruncateText
          as="p"
          className="text-sm text-text-tertiary"
        >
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
        <DialogClose asChild>
          <button
            type="button"
            className="flex items-center justify-center cursor-pointer size-8 rounded-lg hover:bg-background-subtle transition-colors"
            aria-label={t('common.close')}
          >
            <XIcon className="size-5 text-text-secondary" weight="bold" />
          </button>
        </DialogClose>
      </div>
      {profileHeader}
      <div className="p-2">
        <button
          type="button"
          className="relative z-10 flex min-h-10 cursor-pointer select-none items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-text-primary outline-none transition-colors duration-200 w-full hover:bg-secondary"
          onClick={() => {
            closeProfileMenu();
            handleSettings();
          }}
        >
          <GearIcon className="size-5" weight="duotone" />
          {t('header.settings')}
        </button>
        <button
          type="button"
          className="relative z-10 flex min-h-10 cursor-pointer select-none items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-text-primary outline-none transition-colors duration-200 w-full hover:bg-secondary"
          onClick={() => {
            closeProfileMenu();
            handleSwitchClinic();
          }}
        >
          <BuildingOfficeIcon className="size-5" weight="duotone" />
          {t('switchClinic.modal.title')}
        </button>
        <button
          type="button"
          className="relative z-10 flex min-h-10 cursor-pointer select-none items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-error outline-none transition-colors duration-200 w-full hover:bg-secondary"
          onClick={() => {
            closeProfileMenu();
            handleSignOut();
          }}
        >
          <SignOutIcon className="size-5" />
          {t('header.signOut')}
        </button>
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
              >
                <span className="whitespace-nowrap">{item.label}</span>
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
        <NotificationsPopover />
        <Separator orientation="vertical" containerClassName="h-12 md:h-16" />
        {isMobile ? (
          <Dialog open={isProfileMenuOpen} onOpenChange={setIsProfileMenuOpen}>
            <Button
              className="h-12 p-0 hover:bg-primary/5 rounded-none active:bg-primary/8 px-2.5 flex items-center gap-2 cursor-pointer outline-none"
              variant="ghost"
              size="equal"
              onClick={() => setIsProfileMenuOpen(true)}
            >
              <UserAvatar
                name={userName}
                imageUrl={profile.profileData.image}
                size="sm"
              />
            </Button>
            <DialogContent
              className="max-h-[90dvh] rounded-t-2xl border-0 shadow-xl p-0 top-auto bottom-0 translate-y-0 data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom max-md:gap-0"
              showCloseButton={false}
            >
              {mobileMenuContent}
            </DialogContent>
          </Dialog>
        ) : (
          <Menu>
            <MenuTrigger
              className="h-14 md:h-16 p-0 hover:bg-primary/5 rounded-none active:bg-primary/8 px-3 md:ps-3 md:pe-5 flex items-center gap-2 cursor-pointer outline-none"
              render={<div />}
            >
              <UserAvatar
                name={userName}
                imageUrl={profile.profileData.image}
                size="md"
              />
              <div className="hidden md:flex flex-col items-start max-w-32">
                <TruncateText
                  as="p"
                  className="text-sm group-hover:text-primary duration-200 transition-colors w-full"
                >
                  {profile.profileData.name || t('settings.profile.noName')}
                </TruncateText>
                <TruncateText
                  as="p"
                  className="text-xs text-text-tertiary group-hover:text-text-secondary duration-200 transition-colors w-full"
                >
                  {t(
                    `settings.profile.roles.${profile.profileData.role}`,
                    profile.profileData.role
                  )}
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
