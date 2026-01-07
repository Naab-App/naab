import {
  BuildingsIcon,
  CalendarCheckIcon,
  ChartLineUpIcon,
  GearIcon,
  HouseIcon,
  UserIcon,
  UsersIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { NavigationLink } from './navigation-link';
import { Separator } from '@/components/ui/separator';
import type { SidebarHook } from '@/hooks/pages/_app';

const NAVIGATION_LINKS_1 = [
  {
    icon: HouseIcon,
    labelKey: 'commandPalette.items.dashboard',
    href: '/dashboard'
  },
  {
    icon: UsersIcon,
    labelKey: 'commandPalette.items.patients',
    href: '/patients'
  },
  {
    icon: UserIcon,
    labelKey: 'commandPalette.items.dentists',
    href: '/dentists'
  },
  {
    icon: BuildingsIcon,
    labelKey: 'commandPalette.items.branches',
    href: '/branches'
  },
  {
    icon: CalendarCheckIcon,
    labelKey: 'commandPalette.items.reservations',
    href: '/reservations'
  },
  {
    icon: ChartLineUpIcon,
    labelKey: 'commandPalette.items.sales',
    href: '/sales'
  }
];

const NAVIGATION_LINKS_2 = [
  {
    icon: GearIcon,
    labelKey: 'commandPalette.items.settings',
    href: '/settings'
  }
];

interface NavigationLinksProps {
  sidebar: SidebarHook;
}

export function NavigationLinks(props: NavigationLinksProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-y-2 mt-4">
      {NAVIGATION_LINKS_1.map((navigationLink) => (
        <NavigationLink
          key={navigationLink.href}
          icon={navigationLink.icon}
          label={t(navigationLink.labelKey as never)}
          href={navigationLink.href}
          sidebar={props.sidebar}
        />
      ))}
      <Separator />
      {NAVIGATION_LINKS_2.map((navigationLink) => (
        <NavigationLink
          key={navigationLink.href}
          icon={navigationLink.icon}
          label={t(navigationLink.labelKey as never)}
          href={navigationLink.href}
          sidebar={props.sidebar}
        />
      ))}
    </div>
  );
}
