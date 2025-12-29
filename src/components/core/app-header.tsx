import { authClient } from '@/lib/auth-client';
import {
  BellIcon,
  CaretDownIcon,
  CaretLeftIcon,
  CaretRightIcon,
  GearIcon,
  MoonIcon,
  SignOutIcon,
  SunIcon
} from '@phosphor-icons/react';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { Avatar, AvatarFallback } from '../ui/avatar';
import {
  Menu,
  MenuItem,
  MenuPopup,
  MenuSeparator,
  MenuTrigger
} from '../ui/menu';
import { Separator } from '../ui/separator';
import { Switch } from '../ui/switch';
import { Button } from '@/components/ui/button';
import { useBreadcrumbs } from '@/hooks/core/breadcrumbs';
import { useProfile } from '@/hooks/pages/_app/settings/profile';
import { useGlobalStore } from '@/stores/global';
import { cn } from '@/utils/common';

export function AppHeader() {
  const breadcrumbs = useBreadcrumbs();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const theme = useGlobalStore((store) => store.theme);
  const setTheme = useGlobalStore((store) => store.setTheme);

  const profile = useProfile();

  const isDarkMode = theme === 'dark';

  const handleThemeToggle = () => {
    document.body.classList.add('no-transitions');
    setTheme(isDarkMode ? 'light' : 'dark');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.body.classList.remove('no-transitions');
      });
    });
  };

  const handleProfileSettings = () => {
    navigate({ to: '/profile' });
  };

  const handleSignOut = async () => {
    await authClient.signOut();
    navigate({ to: '/sign-in' });
  };

  const userInitial = profile.profileData.name?.[0] || profile.profileData.email?.[0] || '?';

  return (
    <div className="flex items-center justify-between ps-6 border-b border-border-default bg-background-base">
      <nav aria-label="Breadcrumb" className="flex items-center gap-x-2">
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
      <div className="flex items-center">
        <Button
          className="size-16 hover:bg-primary/5 rounded-none active:bg-primary/8 p-0"
          variant="ghost"
          size="equal"
        >
          <BellIcon className="size-6 text-text-secondary" />
        </Button>
        <Separator orientation="vertical" containerClassName="h-16" />
        <Menu>
          <MenuTrigger
            className="h-16 p-0 hover:bg-primary/5 rounded-none active:bg-primary/8 ps-3 pe-5 flex items-center gap-2 cursor-pointer outline-none"
            render={<div />}
          >
            <Avatar className="size-10">
              <AvatarFallback className="bg-primary/15 uppercase">
                {userInitial}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col items-start max-w-32">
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
            <CaretDownIcon className="size-4.5 text-text-tertiary ms-1.5 group-hover:text-text-secondary duration-200 transition-colors" />
          </MenuTrigger>
          <MenuPopup align="end" className="w-56">
            <MenuItem
              className="justify-between cursor-pointer"
              closeOnClick={false}
              onClick={handleThemeToggle}
            >
              <span className="flex items-center gap-2">
                {isDarkMode ? (
                  <MoonIcon className="size-5" />
                ) : (
                  <SunIcon className="size-5" />
                )}
                {t('header.darkMode', 'Dark Mode')}
              </span>
              <Switch
                checked={isDarkMode}
                onClick={(e) => e.stopPropagation()}
                onCheckedChange={handleThemeToggle}
              />
            </MenuItem>
            <MenuSeparator />
            <MenuItem
              className="cursor-pointer"
              onClick={handleProfileSettings}
            >
              <GearIcon className="size-5" />
              {t('header.profileSettings', 'Profile Settings')}
            </MenuItem>
            <MenuSeparator />
            <MenuItem
              className="cursor-pointer"
              variant="destructive"
              onClick={handleSignOut}
            >
              <SignOutIcon className="size-5" />
              {t('header.signOut', 'Sign Out')}
            </MenuItem>
          </MenuPopup>
        </Menu>
      </div>
    </div>
  );
}
