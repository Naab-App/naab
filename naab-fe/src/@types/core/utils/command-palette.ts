import type { DeepSearchConfig } from '@/@types/core/command-palette';
import type { CommandPaletteGroup } from '@/constants/core/command-palette';

export interface CommandPaletteTranslate {
  (key: string, options?: Record<string, unknown>): unknown;
}

export interface FilterGroupsParams {
  groups: CommandPaletteGroup[];
  query: string;
  t: CommandPaletteTranslate;
}

export interface GetDeepSearchItemsParams {
  configs: DeepSearchConfig[];
  query: string;
  t: CommandPaletteTranslate;
}
