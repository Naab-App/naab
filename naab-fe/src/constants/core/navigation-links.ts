import type { PermissionRequirement } from '@/@types/common/permissions';
import type { FileRouteTypes } from '@/routeTree.gen';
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
  ShieldCheckIcon,
  StethoscopeIcon,
  UsersFourIcon,
  UsersIcon,
  WarningDiamondIcon
} from '@phosphor-icons/react';
import type { Icon } from '@phosphor-icons/react';
import { INVOICES_VIEW_REQUIREMENT } from '@/constants/core/invoice-requirements';
import type { Permission } from '@/constants/core/permissions';
import { PERMISSIONS } from '@/constants/core/permissions';
import { VISITS_TREATMENT_PLANS_VIEW_REQUIREMENT } from '@/constants/core/visits-treatment-plans-requirements';
import type { NavigationLinkConfig } from '@/hooks/pages/_app/side-bar/navigation-links';

type Route = FileRouteTypes['fullPaths'];
type NavChild = NonNullable<NavigationLinkConfig['children']>[number];

const perm = (permission: Permission): PermissionRequirement => ({
  permission
});
const child = (
  icon: Icon,
  labelKey: string,
  href: Route,
  permission: Permission
): NavChild => ({ icon, labelKey, href, permission: perm(permission) });
const link = (
  icon: Icon,
  labelKey: string,
  options: {
    href?: Route;
    permission?: PermissionRequirement;
    children?: NavChild[];
  }
): NavigationLinkConfig => ({ icon, labelKey, ...options });

export const ADMIN_LINKS: NavigationLinkConfig[] = [
  link(ShieldCheckIcon, 'commandPalette.items.adminUsers', { href: '/users' })
];

export const PATIENT_LINKS: NavigationLinkConfig[] = [
  link(HouseIcon, 'commandPalette.items.dashboard', { href: '/' }),
  link(UsersIcon, 'commandPalette.items.patients', {
    href: '/patients',
    permission: perm(PERMISSIONS.PATIENTS_READ),
    children: [
      child(
        UsersFourIcon,
        'commandPalette.items.families',
        '/families',
        PERMISSIONS.FAMILIES_READ
      )
    ]
  }),
  link(CalendarCheckIcon, 'commandPalette.items.reservations', {
    href: '/reservations',
    permission: VISITS_TREATMENT_PLANS_VIEW_REQUIREMENT
  }),
  link(ChartLineUpIcon, 'commandPalette.items.sales', {
    href: '/sales',
    permission: INVOICES_VIEW_REQUIREMENT
  }),
  link(FileArrowDownIcon, 'commandPalette.items.reports', {
    href: '/reports',
    permission: perm(PERMISSIONS.REPORTS_READ)
  })
];

export const CLINIC_LINKS: NavigationLinkConfig[] = [
  link(StethoscopeIcon, 'commandPalette.items.clinic', {
    href: '/clinic',
    permission: perm(PERMISSIONS.CLINIC_READ),
    children: [
      child(
        IdentificationBadgeIcon,
        'commandPalette.items.staff',
        '/staff',
        PERMISSIONS.STAFF_READ
      ),
      child(
        BuildingsIcon,
        'commandPalette.items.branches',
        '/branches',
        PERMISSIONS.BRANCHES_READ
      ),
      child(
        PackageIcon,
        'commandPalette.items.stock',
        '/stock',
        PERMISSIONS.STOCK_READ
      ),
      child(
        PillIcon,
        'commandPalette.items.treatments',
        '/treatments',
        PERMISSIONS.TREATMENTS_READ
      ),
      child(
        WarningDiamondIcon,
        'commandPalette.items.allergies',
        '/allergies',
        PERMISSIONS.ALLERGIES_READ
      ),
      child(
        PillIcon,
        'commandPalette.items.medicines',
        '/medicines',
        PERMISSIONS.MEDICINES_READ
      )
    ]
  })
];

export const SETTINGS_LINKS: NavigationLinkConfig[] = [
  link(GearIcon, 'commandPalette.items.settings', { href: '/settings' })
];
