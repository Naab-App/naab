import type { CommandPaletteItem } from '@/constants/core/command-palette';

export type CommandPaletteLevelType =
  | 'root'
  | 'patients'
  | 'patientTabs'
  | 'dentists'
  | 'dentistActions'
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

export interface CommandPalettePatientTabsLevel
  extends CommandPaletteLevelBase {
  type: 'patientTabs';
  patientId: string;
  patientName: string;
}

export interface CommandPaletteDentistsLevel extends CommandPaletteLevelBase {
  type: 'dentists';
}

export interface CommandPaletteDentistActionsLevel
  extends CommandPaletteLevelBase {
  type: 'dentistActions';
  dentistId: string;
  dentistName: string;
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
  | CommandPaletteDentistsLevel
  | CommandPaletteDentistActionsLevel
  | CommandPaletteSettingsLevel
  | CommandPaletteSalesLevel
  | CommandPaletteStaffLevel;

export type DeepSearchRoute = 'settings' | 'sales';

export interface DeepSearchConfig {
  route: DeepSearchRoute;
  parentLabelKey: string;
  items: CommandPaletteItem[];
}
