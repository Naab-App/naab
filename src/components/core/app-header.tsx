import { useState } from 'react';

import { authClient } from '@/lib/auth-client';
import {
  BuildingOfficeIcon,
  CaretDownIcon,
  CaretLeftIcon,
  CaretRightIcon,
  GearIcon,
  ListIcon,
  MonitorIcon,
  MoonIcon,
  SignOutIcon,
  SunIcon
} from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useRouter } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { UserAvatar } from '../ui/avatar';
import { Menu, MenuGroup, MenuItem, MenuPopup, MenuTrigger } from '../ui/menu';
import { Separator } from '../ui/separator';
import { Tabs, TabsList, TabsTab } from '../ui/tabs';
import { NotificationsPopover } from './notifications-popover';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { useBreakpoint } from '@/hooks/common';
import { useBreadcrumbs } from '@/hooks/core/breadcrumbs';
import { useProfile } from '@/hooks/pages/_app/settings/profile';
import type { ThemePreference } from '@/stores/global';
import { useAuthStore } from '@/stores/auth';
import { useMobileSidebarStore } from '@/stores/mobile-sidebar';
import { useSwitchClinicModalStore } from '@/stores/switch-clinic-modal';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { cn } from '@/utils/common';
import { applyThemeMode } from '@/utils/common/apply-preferences';

export function AppHeader() {
  const breadcrumbs = useBreadcrumbs();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isMobile } = useBreakpoint();
  const theme = useUserPreferencesStore((store) => store.appearance.theme);
  const setTheme = useUserPreferencesStore((store) => store.setTheme);

  const profile = useProfile();
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const setLoggingOut = useAuthStore((state) => state.setLoggingOut);

  const handleThemeChange = (value: string | number | null) => {
    if (value) {
      const newTheme = value as ThemePreference;
      setTheme(newTheme);
      applyThemeMode(newTheme);
    }
  };

  const handlePrefetchSettings = () => {
    router.preloadRoute({ to: '/settings' });
  };

  const handleSettings = () => {
    navigate({ to: '/settings' });
  };

  const handleSignOut = async () => {
    setLoggingOut(true);
    try {
      await authClient.signOut();
    } catch {
      // Ignore sign-out errors - proceed with local cleanup
    }
    queryClient.clear();
    navigate({ to: '/sign-in', replace: true });
  };

  const openSwitchClinicModal = useSwitchClinicModalStore(
    (state) => state.open
  );
  const openMobileSidebar = useMobileSidebarStore((state) => state.open);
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
        <p className="text-sm font-medium text-text-primary truncate">
          {profile.profileData.name || t('settings.profile.noName')}
        </p>
        <p className="text-xs text-text-tertiary truncate">{userEmail}</p>
      </div>
    </div>
  );
  const profileTheme = (
    <div
      className="px-2 py-3 border-b border-border"
      onClick={(e) => e.stopPropagation()}
    >
      <Tabs value={theme} onValueChange={handleThemeChange}>
        <TabsList className="w-full">
          <TabsTab value="light" className="flex-1 gap-1.5 text-xs">
            <SunIcon className="size-4" weight="duotone" />
            {t('header.theme.light')}
          </TabsTab>
          <TabsTab value="dark" className="flex-1 gap-1.5 text-xs">
            <MoonIcon className="size-4" weight="duotone" />
            {t('header.theme.dark')}
          </TabsTab>
          <TabsTab value="system" className="flex-1 gap-1.5 text-xs">
            <MonitorIcon className="size-4" weight="duotone" />
            {t('header.theme.system')}
          </TabsTab>
        </TabsList>
      </Tabs>
    </div>
  );
  const desktopMenuContent = (
    <>
      {profileHeader}
      {profileTheme}
      <MenuGroup className="p-1.5">
        <MenuItem
          className="cursor-pointer"
          onClick={handleSettings}
          onMouseEnter={handlePrefetchSettings}
        >
          <GearIcon className="size-5" weight="duotone" />
          {t('header.settings')}
        </MenuItem>
        <MenuItem className="cursor-pointer" onClick={openSwitchClinicModal}>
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
      {profileHeader}
      {profileTheme}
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
            openSwitchClinicModal();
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
          <span className="md:hidden text-sm font-medium text-text-primary truncate max-w-[150px]">
            {currentBreadcrumb.label}
          </span>
        )}
      </div>
      <div className="flex items-center">
        <NotificationsPopover />
        <Separator orientation="vertical" containerClassName="h-14 md:h-16" />
        {isMobile ? (
          <Dialog open={isProfileMenuOpen} onOpenChange={setIsProfileMenuOpen}>
            <Button
              className="h-14 p-0 hover:bg-primary/5 rounded-none active:bg-primary/8 px-3 flex items-center gap-2 cursor-pointer outline-none"
              variant="ghost"
              size="equal"
              onClick={() => setIsProfileMenuOpen(true)}
            >
              <UserAvatar
                name={userName}
                imageUrl={profile.profileData.image}
                size="md"
              />
            </Button>
            <DialogContent
              className="inset-0 rounded-none max-h-dvh border-0 shadow-none p-0"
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
                <p className="text-sm group-hover:text-primary duration-200 transition-colors truncate w-full">
                  {profile.profileData.name || t('settings.profile.noName')}
                </p>
                <p className="text-xs text-text-tertiary group-hover:text-text-secondary duration-200 transition-colors truncate w-full">
                  {t(
                    `settings.profile.roles.${profile.profileData.role}`,
                    profile.profileData.role
                  )}
                </p>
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
