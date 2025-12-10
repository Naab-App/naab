import {
  CalendarIcon,
  GearIcon,
  HouseIcon,
  UserIcon,
  UsersIcon
} from '@phosphor-icons/react';

import { NavigationLink } from './navigation-link';
import { Separator } from '@/components/ui/separator';
import type { SidebarHook } from '@/hooks/pages/_app';

const NAVIGATION_LINKS_1 = [
  {
    icon: HouseIcon,
    label: 'الصفحة الرئيسية',
    href: '/',
    isActive: true
  },
  {
    icon: UsersIcon,
    label: 'المرضى',
    href: '/patients',
    isActive: false
  },
  {
    icon: CalendarIcon,
    label: 'المواعيد',
    href: '/appointments',
    isActive: false
  }
];

const NAVIGATION_LINKS_2 = [
  {
    icon: UserIcon,
    label: 'الملف الشخصي',
    href: '/profile',
    isActive: false
  },
  {
    icon: GearIcon,
    label: 'الإعدادات',
    href: '/settings',
    isActive: false
  }
];

interface NavigationLinksProps {
  sidebar: SidebarHook;
}

export function NavigationLinks(props: NavigationLinksProps) {
  return (
    <div className="flex flex-col gap-y-2 mt-4">
      {NAVIGATION_LINKS_1.map((navigationLink) => (
        <NavigationLink
          key={navigationLink.href}
          {...navigationLink}
          sidebar={props.sidebar}
        />
      ))}
      <Separator />
      {NAVIGATION_LINKS_2.map((navigationLink) => (
        <NavigationLink
          key={navigationLink.href}
          {...navigationLink}
          sidebar={props.sidebar}
        />
      ))}
    </div>
  );
}
