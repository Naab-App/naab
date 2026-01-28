import { useMemo } from 'react';

import {
  BuildingsIcon,
  CalendarCheckIcon,
  ChartLineUpIcon,
  GearIcon,
  HouseIcon,
  IdentificationBadgeIcon,
  StethoscopeIcon,
  UserIcon,
  UsersIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { NavigationLink } from './navigation-link';
import { Separator } from '@/components/ui/separator';
import { getRoutePermission } from '@/constants/core/route-permissions';
import { usePermissions } from '@/hooks/common';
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
    icon: IdentificationBadgeIcon,
    labelKey: 'commandPalette.items.staff',
    href: '/staff'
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
    icon: StethoscopeIcon,
    labelKey: 'commandPalette.items.clinic',
    href: '/clinic'
  },
  {
    icon: GearIcon,
    labelKey: 'commandPalette.items.settings',
    href: '/settings'
  }
];

interface NavigationLinksProps {
  sidebar: SidebarHook;
  onNavigate?: () => void;
}

export function NavigationLinks(props: NavigationLinksProps) {
  const { t } = useTranslation();
  const { hasPermission, isPermissionsReady } = usePermissions();
  const filteredLinks1 = useMemo(() => {
    if (!isPermissionsReady) {
      return [];
    }
    return NAVIGATION_LINKS_1.filter((link) => {
      const requiredPermission = getRoutePermission(link.href);
      if (!requiredPermission) return true;
      return hasPermission(requiredPermission);
    });
  }, [hasPermission, isPermissionsReady]);
  const filteredLinks2 = useMemo(() => {
    if (!isPermissionsReady) {
      return [];
    }
    return NAVIGATION_LINKS_2.filter((link) => {
      const requiredPermission = getRoutePermission(link.href);
      if (!requiredPermission) return true;
      return hasPermission(requiredPermission);
    });
  }, [hasPermission, isPermissionsReady]);
  return (
    <div className="flex flex-col gap-y-2 mt-1.5 xl:mt-4">
      {filteredLinks1.map((navigationLink) => (
        <NavigationLink
          key={navigationLink.href}
          icon={navigationLink.icon}
          label={t(navigationLink.labelKey as never)}
          href={navigationLink.href}
          sidebar={props.sidebar}
          onNavigate={props.onNavigate}
        />
      ))}
      {filteredLinks2.length > 0 && <Separator />}
      {filteredLinks2.map((navigationLink) => (
        <NavigationLink
          key={navigationLink.href}
          icon={navigationLink.icon}
          label={t(navigationLink.labelKey as never)}
          href={navigationLink.href}
          sidebar={props.sidebar}
          onNavigate={props.onNavigate}
        />
      ))}
    </div>
  );
}
