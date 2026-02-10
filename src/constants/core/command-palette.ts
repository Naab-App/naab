import type { Icon } from '@phosphor-icons/react';
import {
  BuildingsIcon,
  CalendarCheckIcon,
  ChartLineUpIcon,
  FileArrowDownIcon,
  GearIcon,
  HouseIcon,
  IdentificationBadgeIcon,
  PaletteIcon,
  StethoscopeIcon,
  UserIcon,
  UsersIcon
} from '@phosphor-icons/react';

import type { FileRouteTypes } from '@/routeTree.gen';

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
  closeOnSelect?: boolean;
}

export interface CommandPaletteGroup {
  id: CommandPaletteGroupId | string;
  labelKey: string;
  items: CommandPaletteItem[];
}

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
        id: 'navigation.dentists',
        labelKey: 'commandPalette.items.dentists',
        icon: UserIcon,
        keywordsKey: 'commandPalette.keywords.dentists',
        to: '/dentists'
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
        icon: PaletteIcon,
        keywordsKey: 'commandPalette.keywords.treatments',
        to: '/treatments'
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
