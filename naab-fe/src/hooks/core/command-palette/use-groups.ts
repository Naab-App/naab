import { useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { CommandPaletteLevelState } from '@/@types/core/command-palette';
import type { DeepSearchConfig } from '@/@types/core/command-palette';
import type {
  CommandPaletteGroup,
  CommandPaletteItem
} from '@/constants/core/command-palette';
import {
  COMMAND_PALETTE_GROUPS,
  ENTITY_LIST_NAV_ITEMS
} from '@/constants/core/command-palette';
import { usePermissions } from '@/hooks/common/permissions';
import type { EntityActionType } from '@/hooks/core/entity-actions';
import {
  MIN_SEARCH_LENGTH,
  SEARCHABLE_LEVEL_TYPES
} from '@/hooks/core/command-palette/constants';
import { singleGroup } from '@/hooks/core/command-palette/helpers';
import {
  filterGroups,
  getDeepSearchItems,
  normalizeQuery
} from '@/utils/core/command-palette/filter';

interface LevelNavigators {
  patients: () => void;
  settings: () => void;
  sales: () => void;
  staff: () => void;
  entityList: (entityType: EntityActionType) => void;
}

interface UseCommandPaletteGroupsOptions {
  currentLevel: CommandPaletteLevelState;
  levelNavigators: LevelNavigators;
  canShowGlobalSearch: boolean;
  isSearchTransitioning: boolean;
  isFetchingVisibleResults: boolean;
  isWaitingForSearchData: boolean;
  levelRetentionKey: string;
  patientsGroupItems: CommandPaletteItem[];
  globalPatientsItems: CommandPaletteItem[];
  staffGroupItems: CommandPaletteItem[];
  globalStaffItems: CommandPaletteItem[];
  entityListItems: CommandPaletteItem[];
  globalEntityGroups: CommandPaletteGroup[];
  settingsGroupItems: CommandPaletteItem[];
  salesGroupItems: CommandPaletteItem[];
  patientTabsGroupItems: CommandPaletteItem[];
  deepSearchConfigs: DeepSearchConfig[];
}

export function useCommandPaletteGroups(options: UseCommandPaletteGroupsOptions) {
  const { t } = useTranslation();
  const permissions = usePermissions();

  const augmentedRootGroups = useMemo<CommandPaletteGroup[]>(() => {
    const subLevelByItemId: Record<string, () => void> = {
      'navigation.patients': options.levelNavigators.patients,
      'navigation.settings': options.levelNavigators.settings,
      'navigation.sales': options.levelNavigators.sales,
      'navigation.staff': options.levelNavigators.staff,
      ...Object.fromEntries(
        ENTITY_LIST_NAV_ITEMS.map((entry) => [
          entry.id,
          () => options.levelNavigators.entityList(entry.entityType)
        ])
      )
    };

    return COMMAND_PALETTE_GROUPS.map((group) => {
      const filteredItems = group.items
        .filter(
          (item) =>
            !item.permissionRequirement ||
            (permissions.isPermissionsReady &&
              permissions.canAccess(item.permissionRequirement))
        )
        .map((item) => {
          return item.id in subLevelByItemId
            ? { ...item, onOpenSubLevel: subLevelByItemId[item.id] }
            : item;
        })
        .sort((a, b) => {
          const aIsDashboard = a.id === 'navigation.dashboard';
          const bIsDashboard = b.id === 'navigation.dashboard';
          if (aIsDashboard !== bIsDashboard) {
            return aIsDashboard ? -1 : 1;
          }

          const aHasSecondStep = !!a.onOpenSubLevel;
          const bHasSecondStep = !!b.onOpenSubLevel;
          if (aHasSecondStep !== bHasSecondStep) {
            return aHasSecondStep ? -1 : 1;
          }

          return 0;
        });

      return { ...group, items: filteredItems };
    }).filter((group) => group.items.length > 0);
  }, [options.levelNavigators, permissions.canAccess, permissions.isPermissionsReady]);

  const rawGroups = useMemo<CommandPaletteGroup[]>(() => {
    switch (options.currentLevel.type) {
      case 'root': {
        const shouldFilterRootNavigation =
          normalizeQuery(options.currentLevel.query).length >= MIN_SEARCH_LENGTH;
        const filteredGroups = filterGroups({
          groups: augmentedRootGroups,
          query: shouldFilterRootNavigation ? options.currentLevel.query : '',
          t
        });

        if (shouldFilterRootNavigation) {
          const deepSearchResults = getDeepSearchItems({
            configs: options.deepSearchConfigs,
            query: options.currentLevel.query,
            t
          });

          if (deepSearchResults.length > 0) {
            const navigationGroup = filteredGroups.find(
              (group) => group.id === 'navigation'
            );
            if (navigationGroup) {
              navigationGroup.items = [
                ...navigationGroup.items,
                ...deepSearchResults
              ];
            } else {
              filteredGroups.push({
                id: 'navigation',
                labelKey: 'commandPalette.groups.navigation',
                items: deepSearchResults
              });
            }
          }
        }

        if (options.canShowGlobalSearch) {
          if (options.globalPatientsItems.length > 0) {
            filteredGroups.push({
              id: 'globalSearchPatients',
              labelKey: 'commandPalette.groups.patients',
              items: options.globalPatientsItems
            });
          }
          if (options.globalStaffItems.length > 0) {
            filteredGroups.push({
              id: 'globalSearchStaff',
              labelKey: 'commandPalette.groups.staff',
              items: options.globalStaffItems
            });
          }

          for (const group of options.globalEntityGroups) {
            filteredGroups.push(group);
          }
        }

        return filteredGroups;
      }
      case 'patients':
        return singleGroup(
          'patients',
          'commandPalette.groups.patients',
          options.patientsGroupItems
        );
      case 'patientTabs':
        return singleGroup(
          'patientTabs',
          'commandPalette.groups.patientTabs',
          options.patientTabsGroupItems,
          { query: options.currentLevel.query, t }
        );
      case 'settings':
        return singleGroup(
          'settings',
          'commandPalette.groups.settings',
          options.settingsGroupItems,
          { query: options.currentLevel.query, t }
        );
      case 'sales':
        return singleGroup(
          'sales',
          'commandPalette.groups.sales',
          options.salesGroupItems,
          { query: options.currentLevel.query, t }
        );
      case 'staff':
        return singleGroup(
          'staff',
          'commandPalette.groups.staff',
          options.staffGroupItems
        );
      case 'entityList': {
        const navItem = ENTITY_LIST_NAV_ITEMS.find(
          (entry) => entry.entityType === options.currentLevel.entityType
        );

        return singleGroup(
          `entityList.${options.currentLevel.entityType}`,
          navItem?.groupLabelKey ?? 'commandPalette.groups.navigation',
          options.entityListItems
        );
      }
      default:
        return [];
    }
  }, [
    augmentedRootGroups,
    options.canShowGlobalSearch,
    options.currentLevel,
    options.deepSearchConfigs,
    options.entityListItems,
    options.globalEntityGroups,
    options.globalPatientsItems,
    options.globalStaffItems,
    options.patientTabsGroupItems,
    options.patientsGroupItems,
    options.salesGroupItems,
    options.settingsGroupItems,
    options.staffGroupItems,
    t
  ]);

  const hasActiveSearchQuery =
    SEARCHABLE_LEVEL_TYPES.has(options.currentLevel.type) &&
    normalizeQuery(options.currentLevel.query).length > 0;

  const retainedGroupsByLevelRef = useRef(
    new Map<string, CommandPaletteGroup[]>()
  );

  const shouldKeepPreviousResults =
    hasActiveSearchQuery &&
    retainedGroupsByLevelRef.current.has(options.levelRetentionKey) &&
    (options.isSearchTransitioning ||
      options.isFetchingVisibleResults ||
      options.isWaitingForSearchData);
  const shouldUpdateRetainedGroups =
    !options.isSearchTransitioning &&
    !options.isFetchingVisibleResults &&
    !options.isWaitingForSearchData;

  useEffect(() => {
    if (!shouldUpdateRetainedGroups) {
      return;
    }
    retainedGroupsByLevelRef.current.set(options.levelRetentionKey, rawGroups);
  }, [options.levelRetentionKey, rawGroups, shouldUpdateRetainedGroups]);

  const groups = useMemo<CommandPaletteGroup[]>(() => {
    if (
      options.currentLevel.type === 'root' &&
      normalizeQuery(options.currentLevel.query).length === 0
    ) {
      return rawGroups;
    }

    const hasRawResults = rawGroups.some((group) => group.items.length > 0);
    if (hasRawResults || !shouldKeepPreviousResults) {
      return rawGroups;
    }

    const retained = retainedGroupsByLevelRef.current.get(
      options.levelRetentionKey
    );

    return retained ?? rawGroups;
  }, [
    options.currentLevel,
    options.levelRetentionKey,
    rawGroups,
    shouldKeepPreviousResults
  ]);

  const flatItems = useMemo(
    () => groups.flatMap((group) => group.items),
    [groups]
  );

  const subLevelItemIds = useMemo(
    () =>
      new Set(
        flatItems.filter((item) => !!item.onOpenSubLevel).map((item) => item.id)
      ),
    [flatItems]
  );

  const hasResults = groups.some((group) => group.items.length > 0);
  const hasRawResults = rawGroups.some((group) => group.items.length > 0);
  const isResolvingVisibleResults =
    options.isSearchTransitioning ||
    options.isFetchingVisibleResults ||
    options.isWaitingForSearchData;

  return {
    groups,
    flatItems,
    subLevelItemIds,
    hasResults,
    hasRawResults,
    isResolvingVisibleResults
  };
}
