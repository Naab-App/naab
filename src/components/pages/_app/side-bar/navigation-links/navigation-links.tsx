import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  BuildingsIcon,
  CalendarCheckIcon,
  ChartLineUpIcon,
  FileArrowDownIcon,
  GearIcon,
  HouseIcon,
  IdentificationBadgeIcon,
  PaletteIcon,
  PackageIcon,
  ShieldWarningIcon,
  StethoscopeIcon,
  UserIcon,
  UsersIcon
} from '@phosphor-icons/react';
import type { Icon } from '@phosphor-icons/react';
import { useRouterState } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { NavigationLink, isPathActive } from './navigation-link';
import { Separator } from '@/components/ui/separator';
import {
  getRouteAnyPermissions,
  getRoutePermission
} from '@/constants/core/route-config';
import { usePermissions } from '@/hooks/common';
import type { SidebarHook } from '@/hooks/pages/_app';
import type { FileRouteTypes } from '@/routeTree.gen';

type Route = FileRouteTypes['fullPaths'];

interface NavigationLinkChild {
  icon: Icon;
  labelKey: string;
  href: Route;
}

interface NavigationLinkConfig {
  icon: Icon;
  labelKey: string;
  href?: Route;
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

const CLINIC_LINKS: NavigationLinkConfig[] = [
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
        icon: PaletteIcon,
        labelKey: 'commandPalette.items.treatments',
        href: '/treatments'
      },
      {
        icon: ShieldWarningIcon,
        labelKey: 'commandPalette.items.allergies',
        href: '/allergies'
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

function getLinkKey(link: NavigationLinkConfig) {
  return link.href ?? link.labelKey;
}

function findActiveGroupKey(
  pathname: string,
  allLinks: NavigationLinkConfig[]
): string | null {
  for (const link of allLinks) {
    if (!link.children?.length) continue;
    const parentActive = link.href
      ? isPathActive(pathname, link.href)
      : false;
    const childActive = link.children.some((child) =>
      isPathActive(pathname, child.href)
    );
    if (parentActive || childActive) {
      return getLinkKey(link);
    }
  }
  return null;
}

interface NavigationLinksProps {
  sidebar: SidebarHook;
  onNavigate?: () => void;
}

export function NavigationLinks(props: NavigationLinksProps) {
  const { t } = useTranslation();
  const { hasPermission, isPermissionsReady } = usePermissions();
  const currentPathname = useRouterState({
    select: (state) => state.location.pathname
  });

  const allConfigLinks = useMemo(
    () => [...PATIENT_LINKS, ...CLINIC_LINKS, ...SETTINGS_LINKS],
    []
  );

  const isInitialRender = useRef(true);
  const prevSidebarOpen = useRef(props.sidebar.isOpen);

  const [expandedKey, setExpandedKey] = useState<string | null>(() =>
    findActiveGroupKey(currentPathname, allConfigLinks)
  );

  useEffect(() => {
    if (isInitialRender.current) {
      isInitialRender.current = false;
      return;
    }
    const wasOpen = prevSidebarOpen.current;
    prevSidebarOpen.current = props.sidebar.isOpen;
    if (wasOpen && !props.sidebar.isOpen) {
      setExpandedKey(null);
    }
    if (!wasOpen && props.sidebar.isOpen) {
      const activeKey = findActiveGroupKey(currentPathname, allConfigLinks);
      setExpandedKey(activeKey);
    }
  }, [props.sidebar.isOpen, currentPathname, allConfigLinks]);

  useEffect(() => {
    if (!props.sidebar.isOpen) return;
    const activeKey = findActiveGroupKey(currentPathname, allConfigLinks);
    if (activeKey) {
      setExpandedKey(activeKey);
    }
  }, [currentPathname, props.sidebar.isOpen, allConfigLinks]);

  const handleToggleExpand = useCallback(
    (linkKey: string) => {
      setExpandedKey((prev) => (prev === linkKey ? null : linkKey));
    },
    []
  );

  const filterLinks = useMemo(() => {
    if (!isPermissionsReady) {
      return { patient: [], clinic: [], settings: [] };
    }
    const hasRoutePermission = (href?: Route) => {
      if (!href) return true;
      const requiredPermission = getRoutePermission(href);
      const anyPermissions = getRouteAnyPermissions(href);
      if (requiredPermission && hasPermission(requiredPermission)) {
        return true;
      }
      if (anyPermissions && anyPermissions.length > 0) {
        return anyPermissions.some((permission) => hasPermission(permission));
      }
      return !requiredPermission;
    };
    const filterByPermission = (links: NavigationLinkConfig[]) =>
      links.reduce<NavigationLinkConfig[]>((filteredLinks, link) => {
        const hasParentPermission = hasRoutePermission(link.href);
        if (!link.children?.length) {
          if (hasParentPermission) {
            filteredLinks.push(link);
          }
          return filteredLinks;
        }
        const filteredChildren = link.children.filter((child) =>
          hasRoutePermission(child.href)
        );
        if (!hasParentPermission && filteredChildren.length === 0) {
          return filteredLinks;
        }
        filteredLinks.push({
          ...link,
          href: hasParentPermission ? link.href : undefined,
          children: filteredChildren
        });
        return filteredLinks;
      }, []);
    return {
      patient: filterByPermission(PATIENT_LINKS),
      clinic: filterByPermission(CLINIC_LINKS),
      settings: filterByPermission(SETTINGS_LINKS)
    };
  }, [hasPermission, isPermissionsReady]);

  const renderLinks = (links: NavigationLinkConfig[]) =>
    links.map((navigationLink) => {
      const linkKey = getLinkKey(navigationLink);
      return (
        <NavigationLink
          key={linkKey}
          icon={navigationLink.icon}
          label={t(navigationLink.labelKey)}
          href={navigationLink.href}
          sidebar={props.sidebar}
          onNavigate={props.onNavigate}
          isExpanded={expandedKey === linkKey}
          onToggleExpand={() => handleToggleExpand(linkKey)}
          nestedLinks={navigationLink.children?.map((child) => ({
            icon: child.icon,
            label: t(child.labelKey),
            href: child.href
          }))}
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
