import type { CommandPaletteLevelState } from '@/@types/core/command-palette';
import type {
  EntityActionType,
  useEntityActions
} from '@/hooks/core/entity-actions';

export interface CommandPaletteLevelStackEntry {
  level: CommandPaletteLevelState;
  savedSelectedId?: string;
}

export interface CommandPaletteSelectionRestore {
  key: number;
  selectedId?: string;
}

export type EntityActionsByType = Record<
  EntityActionType,
  ReturnType<typeof useEntityActions>
>;
