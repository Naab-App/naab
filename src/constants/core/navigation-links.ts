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
import { INVOICES_VIEW_REQUIREMENT } from '@/constants/core/invoice-requirements';
import { PERMISSIONS } from '@/constants/core/permissions';
import { VISITS_TREATMENT_PLANS_VIEW_REQUIREMENT } from '@/constants/core/visits-treatment-plans-requirements';
import type { NavigationLinkConfig } from '@/hooks/pages/_app/side-bar/navigation-links';

export const ADMIN_LINKS: NavigationLinkConfig[] = [
  {
    icon: ShieldCheckIcon,
    labelKey: 'commandPalette.items.adminUsers',
    href: '/users'
  }
];

export const PATIENT_LINKS: NavigationLinkConfig[] = [
  {
    icon: HouseIcon,
    labelKey: 'commandPalette.items.dashboard',
    href: '/'
  },
  {
    icon: UsersIcon,
    labelKey: 'commandPalette.items.patients',
    href: '/patients',
    permission: { permission: PERMISSIONS.PATIENTS_READ },
    children: [
      {
        icon: UsersFourIcon,
        labelKey: 'commandPalette.items.families',
        href: '/families',
        permission: { permission: PERMISSIONS.FAMILIES_READ }
      }
    ]
  },
  {
    icon: CalendarCheckIcon,
    labelKey: 'commandPalette.items.reservations',
    href: '/reservations',
    permission: VISITS_TREATMENT_PLANS_VIEW_REQUIREMENT
  },
  {
    icon: ChartLineUpIcon,
    labelKey: 'commandPalette.items.sales',
    href: '/sales',
    permission: INVOICES_VIEW_REQUIREMENT
  },
  {
    icon: FileArrowDownIcon,
    labelKey: 'commandPalette.items.reports',
    href: '/reports',
    permission: { permission: PERMISSIONS.REPORTS_READ }
  }
];

export const CLINIC_LINKS: NavigationLinkConfig[] = [
  {
    icon: StethoscopeIcon,
    labelKey: 'commandPalette.items.clinic',
    href: '/clinic',
    permission: { permission: PERMISSIONS.CLINIC_READ },
    children: [
      {
        icon: IdentificationBadgeIcon,
        labelKey: 'commandPalette.items.staff',
        href: '/staff',
        permission: { permission: PERMISSIONS.STAFF_READ }
      },
      {
        icon: BuildingsIcon,
        labelKey: 'commandPalette.items.branches',
        href: '/branches',
        permission: { permission: PERMISSIONS.BRANCHES_READ }
      },
      {
        icon: PackageIcon,
        labelKey: 'commandPalette.items.stock',
        href: '/stock',
        permission: { permission: PERMISSIONS.STOCK_READ }
      },
      {
        icon: PillIcon,
        labelKey: 'commandPalette.items.treatments',
        href: '/treatments',
        permission: { permission: PERMISSIONS.TREATMENTS_READ }
      },
      {
        icon: WarningDiamondIcon,
        labelKey: 'commandPalette.items.allergies',
        href: '/allergies',
        permission: { permission: PERMISSIONS.ALLERGIES_READ }
      },
      {
        icon: PillIcon,
        labelKey: 'commandPalette.items.medicines',
        href: '/medicines',
        permission: { permission: PERMISSIONS.MEDICINES_READ }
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
