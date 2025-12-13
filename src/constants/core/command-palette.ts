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
  keywords: string[];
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
        keywords: ['dashboard', 'home', 'الرئيسية', 'لوحة'],
        to: '/dashboard'
      },
      {
        id: 'navigation.patients',
        labelKey: 'commandPalette.items.patients',
        icon: UsersIcon,
        keywords: ['patients', 'customers', 'people', 'المرضى', 'العملاء'],
        to: '/patients'
      },
      {
        id: 'navigation.appointments',
        labelKey: 'commandPalette.items.appointments',
        icon: CalendarIcon,
        keywords: ['appointments', 'calendar', 'schedule', 'المواعيد', 'جدول'],
        to: '/appointments'
      },
      {
        id: 'navigation.dentists',
        labelKey: 'commandPalette.items.dentists',
        icon: UserIcon,
        keywords: ['dentists', 'doctors', 'staff', 'الأطباء', 'الطاقم'],
        to: '/dentists'
      },
      {
        id: 'navigation.profile',
        labelKey: 'commandPalette.items.profile',
        icon: UserIcon,
        keywords: ['profile', 'account', 'me', 'الملف', 'حساب'],
        to: '/profile'
      },
      {
        id: 'navigation.settings',
        labelKey: 'commandPalette.items.settings',
        icon: GearIcon,
        keywords: ['settings', 'preferences', 'config', 'الإعدادات', 'تفضيلات'],
        to: '/settings'
      }
    ]
  }
];
