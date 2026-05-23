import { useDebounce } from '@/hooks/common/debounce';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import type { CommandPaletteLevelState } from '@/@types/core/command-palette';
import type {
  CommandPaletteGroup,
  CommandPaletteItem
} from '@/constants/core/command-palette';
import { ENTITY_LIST_NAV_ITEMS } from '@/constants/core/command-palette';
import type { EntityActionType } from '@/hooks/core/entity-actions';
import { useEntityActions } from '@/hooks/core/entity-actions';
import {
  type CommandPaletteTranslate,
  filterGroups,
  stripQuery
} from '@/utils/core/command-palette/filter';
import { formatReportExportCommandPaletteItem } from '@/utils/core/command-palette/item-builders';

export function getCommandPaletteLevelRetentionKey(
  level: CommandPaletteLevelState
): string {
  if (level.type === 'patientTabs') {
    return `patientTabs:${level.patientId}`;
  }

  if (level.type === 'entityList') {
    return `entityList:${level.entityType}`;
  }

  return level.type;
}

export function getLevelSearchValue(
  currentLevel: CommandPaletteLevelState,
  levelType: CommandPaletteLevelState['type']
): string {
  return currentLevel.type === levelType ? stripQuery(currentLevel.query) : '';
}

export function useDebouncedLevelSearch(
  level: CommandPaletteLevelState,
  readValue: (currentLevel: CommandPaletteLevelState) => string,
  debounceMs: number = SEARCH_INPUT_DEBOUNCE_MS
) {
  const value = readValue(level);
  const debounced = useDebounce(value, debounceMs);

  return { value, debounced };
}

export function singleGroup(
  id: string,
  labelKey: string,
  items: CommandPaletteItem[],
  filter?: { query: string; t: CommandPaletteTranslate }
): CommandPaletteGroup[] {
  const groups: CommandPaletteGroup[] = [{ id, labelKey, items }];

  return filter
    ? filterGroups({ groups, query: filter.query, t: filter.t })
    : groups;
}

export function buildEntitySearchItems(options: {
  entityType: EntityActionType;
  items: { id: string; name: string }[];
  idPrefix: string;
  navItem: (typeof ENTITY_LIST_NAV_ITEMS)[number];
  entityActionsByType: Record<
    EntityActionType,
    ReturnType<typeof useEntityActions>
  >;
  language: string;
  t: CommandPaletteTranslate;
}): CommandPaletteItem[] {
  return options.items.map((item) => {
    const reportItem =
      options.entityType === 'reports'
        ? formatReportExportCommandPaletteItem({
            name: item.name,
            language: options.language,
            t: options.t
          })
        : null;

    return {
      id: `${options.idPrefix}.${item.id}`,
      labelKey: reportItem?.label ?? item.name,
      icon: options.navItem.icon,
      keywords: reportItem?.keywords ?? [item.name],
      onSelect: () =>
        options.entityActionsByType[options.entityType].click(item)
    };
  });
}
