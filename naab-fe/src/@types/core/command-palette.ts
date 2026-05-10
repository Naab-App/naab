import type { CommandPaletteItem } from '@/constants/core/command-palette';
import type { EntityActionType } from '@/hooks/core/entity-actions';

export type CommandPaletteLevelType =
  | 'root'
  | 'patients'
  | 'patientTabs'
  | 'settings'
  | 'sales'
  | 'staff'
  | 'entityList';

export interface CommandPaletteLevelBase {
  type: CommandPaletteLevelType;
  query: string;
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

export interface CommandPaletteEntityListLevel extends CommandPaletteLevelBase {
  type: 'entityList';
  entityType: EntityActionType;
}

export type CommandPaletteLevelState =
  | CommandPaletteRootLevel
  | CommandPalettePatientsLevel
  | CommandPalettePatientTabsLevel
  | CommandPaletteSettingsLevel
  | CommandPaletteSalesLevel
  | CommandPaletteStaffLevel
  | CommandPaletteEntityListLevel;

export type DeepSearchRoute = 'settings' | 'sales';

export interface DeepSearchConfig {
  route: DeepSearchRoute;
  parentLabelKey: string;
  items: CommandPaletteItem[];
}
