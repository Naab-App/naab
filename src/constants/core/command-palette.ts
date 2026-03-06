import type { FileRouteTypes } from '@/routeTree.gen';
import type { Icon } from '@phosphor-icons/react';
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
import type { EntityActionType } from '@/hooks/core/entity-actions';

type Route = FileRouteTypes['fullPaths'];

export type CommandPaletteGroupId = 'navigation';

export interface CommandPaletteItem {
  id: string;
  labelKey: string;
  icon: Icon;
  keywords?: string[];
  keywordsKey?: string;
  to?: Route;
  onSelect?: () => void;
  onOpenSubLevel?: () => void;
  onPrefetch?: () => void;
  closeOnSelect?: boolean;
}

export interface CommandPaletteGroup {
  id: CommandPaletteGroupId | string;
  labelKey: string;
  items: CommandPaletteItem[];
}

export interface EntityListNavItem {
  id: string;
  entityType: EntityActionType;
  labelKey: string;
  groupLabelKey: string;
  icon: Icon;
  keywordsKey: string;
  to: Route;
}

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
    labelKey: 'commandPalette.items.prescriptions',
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
        to: '/dashboard'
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
        to: '/reservations'
      },
      {
        id: 'navigation.sales',
        labelKey: 'commandPalette.items.sales',
        icon: ChartLineUpIcon,
        keywordsKey: 'commandPalette.keywords.sales',
        to: '/sales'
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
        labelKey: 'commandPalette.items.prescriptions',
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
        to: '/allergies'
      },
      {
        id: 'navigation.clinic',
        labelKey: 'commandPalette.items.clinic',
        icon: StethoscopeIcon,
        keywordsKey: 'commandPalette.keywords.clinic',
        to: '/clinic'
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
