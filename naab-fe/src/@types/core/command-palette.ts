import type { CommandPaletteItem } from '@/constants/core/command-palette';
import type { EntityActionType } from '@/hooks/core/entity-actions';

type CommandPaletteLevelType =
  | 'root'
  | 'patients'
  | 'patientTabs'
  | 'settings'
  | 'sales'
  | 'staff'
  | 'entityList';

interface CommandPaletteLevelBase {
  type: CommandPaletteLevelType;
  query: string;
}

export interface CommandPaletteRootLevel extends CommandPaletteLevelBase {
  type: 'root';
}

interface CommandPalettePatientsLevel extends CommandPaletteLevelBase {
  type: 'patients';
}

interface CommandPalettePatientTabsLevel extends CommandPaletteLevelBase {
  type: 'patientTabs';
  patientId: string;
  patientName: string;
}

interface CommandPaletteSettingsLevel extends CommandPaletteLevelBase {
  type: 'settings';
}

interface CommandPaletteSalesLevel extends CommandPaletteLevelBase {
  type: 'sales';
}

interface CommandPaletteStaffLevel extends CommandPaletteLevelBase {
  type: 'staff';
}

interface CommandPaletteEntityListLevel extends CommandPaletteLevelBase {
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

export interface DeepSearchConfig {
  route: 'settings' | 'sales';
  parentLabelKey: string;
  items: CommandPaletteItem[];
}
