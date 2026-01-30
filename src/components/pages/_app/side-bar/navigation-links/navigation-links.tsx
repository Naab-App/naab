import { useMemo } from 'react';

import {
  BuildingsIcon,
  CalendarCheckIcon,
  ChartLineUpIcon,
  GearIcon,
  HouseIcon,
  IdentificationBadgeIcon,
  PackageIcon,
  StethoscopeIcon,
  UserIcon,
  UsersIcon
} from '@phosphor-icons/react';
import type { Icon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { NavigationLink } from './navigation-link';
import { Separator } from '@/components/ui/separator';
import { getRoutePermission } from '@/constants/core/route-permissions';
import { usePermissions } from '@/hooks/common';
import type { SidebarHook } from '@/hooks/pages/_app';

interface NavigationLinkChild {
  icon: Icon;
  labelKey: string;
  href: string;
}

interface NavigationLinkConfig {
  icon: Icon;
  labelKey: string;
  href: string;
  children?: NavigationLinkChild[];
}

const PATIENT_LINKS: NavigationLinkConfig[] = [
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
    icon: CalendarCheckIcon,
    labelKey: 'commandPalette.items.reservations',
    href: '/reservations'
  }
];

const TEAM_LINKS: NavigationLinkConfig[] = [
  {
    icon: ChartLineUpIcon,
    labelKey: 'commandPalette.items.sales',
    href: '/sales'
  },
  {
    icon: PackageIcon,
    labelKey: 'commandPalette.items.stock',
    href: '/stock'
  },
  {
    icon: StethoscopeIcon,
    labelKey: 'commandPalette.items.clinic',
    href: '/clinic',
    children: [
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
      }
    ]
  }
];

const SETTINGS_LINKS: NavigationLinkConfig[] = [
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

  const filterLinks = useMemo(() => {
    if (!isPermissionsReady) {
      return { patient: [], team: [], settings: [] };
    }
    const filterByPermission = (links: NavigationLinkConfig[]) =>
      links
        .filter((link) => {
          const requiredPermission = getRoutePermission(link.href);
          if (!requiredPermission) return true;
          return hasPermission(requiredPermission);
        })
        .map((link) => {
          if (!link.children) return link;
          const filteredChildren = link.children.filter((child) => {
            const requiredPermission = getRoutePermission(child.href);
            if (!requiredPermission) return true;
            return hasPermission(requiredPermission);
          });
          return { ...link, children: filteredChildren };
        });
    return {
      patient: filterByPermission(PATIENT_LINKS),
      team: filterByPermission(TEAM_LINKS),
      settings: filterByPermission(SETTINGS_LINKS)
    };
  }, [hasPermission, isPermissionsReady]);

  const renderLinks = (links: NavigationLinkConfig[]) =>
    links.map((navigationLink) => (
      <NavigationLink
        key={navigationLink.href}
        icon={navigationLink.icon}
        label={t(navigationLink.labelKey as never)}
        href={navigationLink.href}
        sidebar={props.sidebar}
        onNavigate={props.onNavigate}
        nestedLinks={navigationLink.children?.map((child) => ({
          icon: child.icon,
          label: t(child.labelKey as never),
          href: child.href
        }))}
      />
    ));

  return (
    <div className="flex flex-col gap-y-2 mt-1.5 xl:mt-4">
      {renderLinks(filterLinks.patient)}
      {filterLinks.patient.length > 0 && <Separator />}
      {renderLinks(filterLinks.team)}
      {filterLinks.settings.length > 0 && <Separator />}
      {renderLinks(filterLinks.settings)}
    </div>
  );
}
