import type { CommandPaletteItem } from '@/constants/core/command-palette';

export type CommandPaletteLevelType =
  | 'root'
  | 'patients'
  | 'patientTabs'
  | 'settings'
  | 'sales'
  | 'staff';

export interface CommandPaletteLevelBase {
  type: CommandPaletteLevelType;
  query: string;
  selectedId?: string;
}

export interface CommandPaletteRootLevel extends CommandPaletteLevelBase {
  type: 'root';
}

export interface CommandPalettePatientsLevel extends CommandPaletteLevelBase {
  type: 'patients';
}

export interface CommandPalettePatientTabsLevel extends CommandPaletteLevelBase {
  type: 'patientTabs';
  patientId: string;
  patientName: string;
}

export interface CommandPaletteSettingsLevel extends CommandPaletteLevelBase {
  type: 'settings';
}

export interface CommandPaletteSalesLevel extends CommandPaletteLevelBase {
  type: 'sales';
}

export interface CommandPaletteStaffLevel extends CommandPaletteLevelBase {
  type: 'staff';
}

export type CommandPaletteLevelState =
  | CommandPaletteRootLevel
  | CommandPalettePatientsLevel
  | CommandPalettePatientTabsLevel
  | CommandPaletteSettingsLevel
  | CommandPaletteSalesLevel
  | CommandPaletteStaffLevel;

export type DeepSearchRoute = 'settings' | 'sales';

export interface DeepSearchConfig {
  route: DeepSearchRoute;
  parentLabelKey: string;
  items: CommandPaletteItem[];
}
