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
  UsersFourIcon,
  UsersIcon,
  WarningDiamondIcon
} from '@phosphor-icons/react';
import type { NavigationLinkConfig } from '@/hooks/pages/_app/side-bar/navigation-links';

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
    children: [
      {
        icon: UsersFourIcon,
        labelKey: 'commandPalette.items.families',
        href: '/families'
      }
    ]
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
    icon: StethoscopeIcon,
    labelKey: 'commandPalette.items.clinic',
    href: '/clinic',
    children: [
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
      },
      {
        icon: PillIcon,
        labelKey: 'commandPalette.items.medicines',
        href: '/medicines'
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
