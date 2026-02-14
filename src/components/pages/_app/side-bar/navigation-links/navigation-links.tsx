import {
  BuildingsIcon,
  CalendarCheckIcon,
  ChartLineUpIcon,
  FileArrowDownIcon,
  GearIcon,
  HouseIcon,
  IdentificationBadgeIcon,
  PackageIcon,
  PillIcon,
  StethoscopeIcon,
  UserIcon,
  UsersIcon,
  WarningDiamondIcon
} from '@phosphor-icons/react';
import { NavigationLink } from '@/components/pages/_app/side-bar/navigation-links/navigation-link';
import { Separator } from '@/components/ui/separator';
import type {
  NavigationLinkConfig,
  NavigationLinksHook
} from '@/hooks/pages/_app/side-bar/navigation-links';
import { getLinkKey } from '@/hooks/pages/_app/side-bar/navigation-links';
import type { SidebarHook } from '@/hooks/pages/_app/sidebar';

export const PATIENT_LINKS: NavigationLinkConfig[] = [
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
  },
  {
    icon: ChartLineUpIcon,
    labelKey: 'commandPalette.items.sales',
    href: '/sales'
  },
  {
    icon: FileArrowDownIcon,
    labelKey: 'commandPalette.items.reports',
    href: '/reports'
  }
];

export const CLINIC_LINKS: NavigationLinkConfig[] = [
  {
    icon: IdentificationBadgeIcon,
    labelKey: 'commandPalette.items.staff',
    href: '/staff',
    children: [
      {
        icon: UserIcon,
        labelKey: 'commandPalette.items.dentists',
        href: '/dentists'
      }
    ]
  },
  {
    icon: StethoscopeIcon,
    labelKey: 'commandPalette.items.clinic',
    href: '/clinic',
    children: [
      {
        icon: BuildingsIcon,
        labelKey: 'commandPalette.items.branches',
        href: '/branches'
      },
      {
        icon: PackageIcon,
        labelKey: 'commandPalette.items.stock',
        href: '/stock'
      },
      {
        icon: PillIcon,
        labelKey: 'commandPalette.items.treatments',
        href: '/treatments'
      },
      {
        icon: WarningDiamondIcon,
        labelKey: 'commandPalette.items.allergies',
        href: '/allergies'
      }
    ]
  }
];

export const SETTINGS_LINKS: NavigationLinkConfig[] = [
  {
    icon: GearIcon,
    labelKey: 'commandPalette.items.settings',
    href: '/settings'
  }
];

interface NavigationLinksProps {
  navigationLinks: NavigationLinksHook;
  sidebar: SidebarHook;
  onNavigate?: () => void;
}

export function NavigationLinks(props: NavigationLinksProps) {
  const { t, expandedKey, handleToggleExpand, filterLinks } =
    props.navigationLinks;

  const renderLinks = (links: NavigationLinkConfig[]) =>
    links.map((navigationLink) => {
      const linkKey = getLinkKey(navigationLink);
      const nestedLinks = navigationLink.children?.map((child) => ({
        icon: child.icon,
        label: t(child.labelKey),
        href: child.href
      }));

      return (
        <NavigationLink
          key={linkKey}
          navigationLink={{
            icon: navigationLink.icon,
            label: t(navigationLink.labelKey),
            href: navigationLink.href,
            nestedLinks
          }}
          sidebar={props.sidebar}
          onNavigate={props.onNavigate}
          isExpanded={expandedKey === linkKey}
          onToggleExpand={() => handleToggleExpand(linkKey)}
        />
      );
    });

  return (
    <div className="flex flex-col gap-y-2 mt-1.5 xl:mt-4">
      {renderLinks(filterLinks.patient)}
      {filterLinks.clinic.length > 0 && <Separator />}
      {renderLinks(filterLinks.clinic)}
      {filterLinks.settings.length > 0 && <Separator />}
      {renderLinks(filterLinks.settings)}
    </div>
  );
}
