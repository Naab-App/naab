import {
  CalendarIcon,
  GearIcon,
  HouseIcon,
  UserIcon,
  UsersIcon
} from '@phosphor-icons/react';
import type { Icon } from '@phosphor-icons/react';

export type CommandPaletteGroupId = 'navigation';

export interface CommandPaletteItem {
  id: string;
  labelKey: string;
  icon: Icon;
  keywords?: string[];
  keywordsKey?: string;
  to?: string;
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
        id: 'navigation.appointments',
        labelKey: 'commandPalette.items.appointments',
        icon: CalendarIcon,
        keywordsKey: 'commandPalette.keywords.appointments',
        to: '/appointments'
      },
      {
        id: 'navigation.dentists',
        labelKey: 'commandPalette.items.dentists',
        icon: UserIcon,
        keywordsKey: 'commandPalette.keywords.dentists',
        to: '/dentists'
      },
      {
        id: 'navigation.profile',
        labelKey: 'commandPalette.items.profile',
        icon: UserIcon,
        keywordsKey: 'commandPalette.keywords.profile',
        to: '/profile'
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
