import type {
  CommandPaletteGroup,
  EntityListNavItem
} from '@/@types/core/constants/command-palette';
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
  PrescriptionIcon,
  StethoscopeIcon,
  UsersIcon,
  WarningDiamondIcon
} from '@phosphor-icons/react';
import { INVOICES_VIEW_REQUIREMENT } from '@/constants/core/invoice-requirements';
import { PERMISSIONS } from '@/constants/core/permissions';
import { VISITS_TREATMENT_PLANS_VIEW_REQUIREMENT } from '@/constants/core/visits-treatment-plans-requirements';

export type {
  CommandPaletteGroup,
  CommandPaletteGroupId,
  CommandPaletteItem,
  EntityListNavItem
} from '@/@types/core/constants/command-palette';

export const ENTITY_LIST_NAV_ITEMS: EntityListNavItem[] = [
  {
    id: 'navigation.branches',
    entityType: 'branches',
    labelKey: 'commandPalette.items.branches',
    groupLabelKey: 'commandPalette.groups.branches',
    icon: BuildingsIcon,
    keywordsKey: 'commandPalette.keywords.branches',
    to: '/branches'
  },
  {
    id: 'navigation.reports',
    entityType: 'reports',
    labelKey: 'commandPalette.items.reports',
    groupLabelKey: 'commandPalette.groups.reports',
    icon: FileArrowDownIcon,
    keywordsKey: 'commandPalette.keywords.reports',
    to: '/reports'
  },
  {
    id: 'navigation.treatments',
    entityType: 'treatments',
    labelKey: 'commandPalette.items.treatments',
    groupLabelKey: 'commandPalette.groups.treatments',
    icon: PillIcon,
    keywordsKey: 'commandPalette.keywords.treatments',
    to: '/treatments'
  },
  {
    id: 'navigation.medicines',
    entityType: 'medicines',
    labelKey: 'commandPalette.items.medicines',
    groupLabelKey: 'commandPalette.groups.medicines',
    icon: PrescriptionIcon,
    keywordsKey: 'commandPalette.keywords.medicines',
    to: '/medicines'
  },
  {
    id: 'navigation.stock',
    entityType: 'stock',
    labelKey: 'commandPalette.items.stock',
    groupLabelKey: 'commandPalette.groups.stock',
    icon: PackageIcon,
    keywordsKey: 'commandPalette.keywords.stock',
    to: '/stock'
  },
  {
    id: 'navigation.allergies',
    entityType: 'allergies',
    labelKey: 'commandPalette.items.allergies',
    groupLabelKey: 'commandPalette.groups.allergies',
    icon: WarningDiamondIcon,
    keywordsKey: 'commandPalette.keywords.allergies',
    to: '/allergies'
  }
];

export const COMMAND_PALETTE_GROUPS: CommandPaletteGroup[] = [
  {
    id: 'navigation',
    labelKey: 'commandPalette.groups.navigation',
    items: [
      {
        id: 'navigation.dashboard',
        labelKey: 'commandPalette.items.dashboard',
        icon: HouseIcon,
        keywordsKey: 'commandPalette.keywords.dashboard',
        to: '/'
      },
      {
        id: 'navigation.patients',
        labelKey: 'commandPalette.items.patients',
        icon: UsersIcon,
        keywordsKey: 'commandPalette.keywords.patients',
        to: '/patients'
      },
      {
        id: 'navigation.staff',
        labelKey: 'commandPalette.items.staff',
        icon: IdentificationBadgeIcon,
        keywordsKey: 'commandPalette.keywords.staff',
        to: '/staff'
      },
      {
        id: 'navigation.branches',
        labelKey: 'commandPalette.items.branches',
        icon: BuildingsIcon,
        keywordsKey: 'commandPalette.keywords.branches',
        to: '/branches'
      },
      {
        id: 'navigation.reservations',
        labelKey: 'commandPalette.items.reservations',
        icon: CalendarCheckIcon,
        keywordsKey: 'commandPalette.keywords.reservations',
        to: '/reservations',
        permissionRequirement: VISITS_TREATMENT_PLANS_VIEW_REQUIREMENT
      },
      {
        id: 'navigation.sales',
        labelKey: 'commandPalette.items.sales',
        icon: ChartLineUpIcon,
        keywordsKey: 'commandPalette.keywords.sales',
        to: '/sales',
        permissionRequirement: INVOICES_VIEW_REQUIREMENT
      },
      {
        id: 'navigation.reports',
        labelKey: 'commandPalette.items.reports',
        icon: FileArrowDownIcon,
        keywordsKey: 'commandPalette.keywords.reports',
        to: '/reports'
      },
      {
        id: 'navigation.treatments',
        labelKey: 'commandPalette.items.treatments',
        icon: PillIcon,
        keywordsKey: 'commandPalette.keywords.treatments',
        to: '/treatments'
      },
      {
        id: 'navigation.medicines',
        labelKey: 'commandPalette.items.medicines',
        icon: PrescriptionIcon,
        keywordsKey: 'commandPalette.keywords.medicines',
        to: '/medicines'
      },
      {
        id: 'navigation.stock',
        labelKey: 'commandPalette.items.stock',
        icon: PackageIcon,
        keywordsKey: 'commandPalette.keywords.stock',
        to: '/stock'
      },
      {
        id: 'navigation.allergies',
        labelKey: 'commandPalette.items.allergies',
        icon: WarningDiamondIcon,
        keywordsKey: 'commandPalette.keywords.allergies',
        to: '/allergies',
        permissionRequirement: { permission: PERMISSIONS.ALLERGIES_READ }
      },
      {
        id: 'navigation.clinic',
        labelKey: 'commandPalette.items.clinic',
        icon: StethoscopeIcon,
        keywordsKey: 'commandPalette.keywords.clinic',
        to: '/clinic',
        permissionRequirement: { permission: PERMISSIONS.CLINIC_READ }
      },
      {
        id: 'navigation.settings',
        labelKey: 'commandPalette.items.settings',
        icon: GearIcon,
        keywordsKey: 'commandPalette.keywords.settings',
        to: '/settings'
      }
    ]
  }
];
