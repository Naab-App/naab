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
import type { EntityActionType } from '@/hooks/core/entity-actions';
import { usePermissions } from '@/hooks/common/permissions';
import {
  MIN_SEARCH_LENGTH,
  SEARCHABLE_LEVEL_TYPES
} from '@/hooks/core/command-palette/constants';
import {
  getCommandPaletteLevelRetentionKey,
  singleGroup
} from '@/hooks/core/command-palette/helpers';
import {
  filterGroups,
  getDeepSearchItems,
  normalizeQuery
} from '@/utils/core/command-palette/filter';

interface UseCommandPaletteGroupsOptions {
  currentLevel: CommandPaletteLevelState;
  levelNavigators: {
    patients: () => void;
    settings: () => void;
    sales: () => void;
    staff: () => void;
    entityList: (entityType: EntityActionType) => void;
  };
  canShowGlobalSearch: boolean;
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
  isSearchTransitioning: boolean;
  isFetchingVisibleResults: boolean;
  isWaitingForSearchData: boolean;
}

export function useCommandPaletteGroups(options: UseCommandPaletteGroupsOptions) {
  const { t } = useTranslation();
  const permissions = usePermissions();

  const {
    currentLevel,
    levelNavigators,
    canShowGlobalSearch,
    patientsGroupItems,
    globalPatientsItems,
    staffGroupItems,
    globalStaffItems,
    entityListItems,
    globalEntityGroups,
    settingsGroupItems,
    salesGroupItems,
    patientTabsGroupItems,
    deepSearchConfigs,
    isSearchTransitioning,
    isFetchingVisibleResults,
    isWaitingForSearchData
  } = options;

  const augmentedRootGroups = useMemo<CommandPaletteGroup[]>(() => {
    const subLevelByItemId: Record<string, () => void> = {
      'navigation.patients': levelNavigators.patients,
      'navigation.settings': levelNavigators.settings,
      'navigation.sales': levelNavigators.sales,
      'navigation.staff': levelNavigators.staff,
      ...Object.fromEntries(
        ENTITY_LIST_NAV_ITEMS.map((entry) => [
          entry.id,
          () => levelNavigators.entityList(entry.entityType)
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
        .map((item) =>
          item.id in subLevelByItemId
            ? { ...item, onOpenSubLevel: subLevelByItemId[item.id] }
            : item
        )
        .sort((a, b) => {
          const aIsDashboard = a.id === 'navigation.dashboard';
          const bIsDashboard = b.id === 'navigation.dashboard';
          if (aIsDashboard !== bIsDashboard) return aIsDashboard ? -1 : 1;

          const aHasSecondStep = !!a.onOpenSubLevel;
          const bHasSecondStep = !!b.onOpenSubLevel;
          if (aHasSecondStep !== bHasSecondStep) return aHasSecondStep ? -1 : 1;

          return 0;
        });

      return { ...group, items: filteredItems };
    }).filter((group) => group.items.length > 0);
  }, [levelNavigators, permissions.canAccess, permissions.isPermissionsReady]);

  const rawGroups = useMemo<CommandPaletteGroup[]>(() => {
    switch (currentLevel.type) {
      case 'root': {
        const shouldFilterRootNavigation =
          normalizeQuery(currentLevel.query).length >= MIN_SEARCH_LENGTH;
        const filteredGroups = filterGroups({
          groups: augmentedRootGroups,
          query: shouldFilterRootNavigation ? currentLevel.query : '',
          t
        });

        if (shouldFilterRootNavigation) {
          const deepSearchResults = getDeepSearchItems({
            configs: deepSearchConfigs,
            query: currentLevel.query,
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

        if (canShowGlobalSearch) {
          if (globalPatientsItems.length > 0) {
            filteredGroups.push({
              id: 'globalSearchPatients',
              labelKey: 'commandPalette.groups.patients',
              items: globalPatientsItems
            });
          }
          if (globalStaffItems.length > 0) {
            filteredGroups.push({
              id: 'globalSearchStaff',
              labelKey: 'commandPalette.groups.staff',
              items: globalStaffItems
            });
          }
          for (const group of globalEntityGroups) {
            filteredGroups.push(group);
          }
        }

        return filteredGroups;
      }
      case 'patients':
        return singleGroup(
          'patients',
          'commandPalette.groups.patients',
          patientsGroupItems
        );
      case 'patientTabs':
        return singleGroup(
          'patientTabs',
          'commandPalette.groups.patientTabs',
          patientTabsGroupItems,
          { query: currentLevel.query, t }
        );
      case 'settings':
        return singleGroup(
          'settings',
          'commandPalette.groups.settings',
          settingsGroupItems,
          { query: currentLevel.query, t }
        );
      case 'sales':
        return singleGroup(
          'sales',
          'commandPalette.groups.sales',
          salesGroupItems,
          { query: currentLevel.query, t }
        );
      case 'staff':
        return singleGroup(
          'staff',
          'commandPalette.groups.staff',
          staffGroupItems
        );
      case 'entityList': {
        const navItem = ENTITY_LIST_NAV_ITEMS.find(
          (entry) => entry.entityType === currentLevel.entityType
        );

        return singleGroup(
          `entityList.${currentLevel.entityType}`,
          navItem?.groupLabelKey ?? 'commandPalette.groups.navigation',
          entityListItems
        );
      }
      default:
        return [];
    }
  }, [
    augmentedRootGroups,
    canShowGlobalSearch,
    currentLevel,
    deepSearchConfigs,
    entityListItems,
    globalEntityGroups,
    globalPatientsItems,
    globalStaffItems,
    patientTabsGroupItems,
    patientsGroupItems,
    salesGroupItems,
    settingsGroupItems,
    staffGroupItems,
    t
  ]);

  const hasActiveSearchQuery =
    SEARCHABLE_LEVEL_TYPES.has(currentLevel.type) &&
    normalizeQuery(currentLevel.query).length > 0;

  const levelRetentionKey = getCommandPaletteLevelRetentionKey(currentLevel);

  const retainedGroupsByLevelRef = useRef(
    new Map<string, CommandPaletteGroup[]>()
  );

  const shouldKeepPreviousResults =
    hasActiveSearchQuery &&
    retainedGroupsByLevelRef.current.has(levelRetentionKey) &&
    (isSearchTransitioning ||
      isFetchingVisibleResults ||
      isWaitingForSearchData);
  const shouldUpdateRetainedGroups =
    !isSearchTransitioning &&
    !isFetchingVisibleResults &&
    !isWaitingForSearchData;

  useEffect(() => {
    if (!shouldUpdateRetainedGroups) return;
    retainedGroupsByLevelRef.current.set(levelRetentionKey, rawGroups);
  }, [levelRetentionKey, rawGroups, shouldUpdateRetainedGroups]);

  const groups = useMemo<CommandPaletteGroup[]>(() => {
    if (
      currentLevel.type === 'root' &&
      normalizeQuery(currentLevel.query).length === 0
    ) {
      return rawGroups;
    }

    const hasRawResults = rawGroups.some((group) => group.items.length > 0);
    if (hasRawResults || !shouldKeepPreviousResults) return rawGroups;

    return (
      retainedGroupsByLevelRef.current.get(levelRetentionKey) ?? rawGroups
    );
  }, [currentLevel, levelRetentionKey, rawGroups, shouldKeepPreviousResults]);

  const flatItems = useMemo(
    () => groups.flatMap((group) => group.items),
    [groups]
  );

  const hasResults = groups.some((group) => group.items.length > 0);
  const isResolvingVisibleResults =
    isSearchTransitioning || isFetchingVisibleResults || isWaitingForSearchData;

  return {
    groups,
    flatItems,
    hasResults,
    isResolvingVisibleResults
  };
}
