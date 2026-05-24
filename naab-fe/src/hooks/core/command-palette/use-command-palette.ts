import { useCommandPaletteData } from '@/hooks/core/command-palette/use-data';
import { useCommandPaletteEntityActionsMap } from '@/hooks/core/command-palette/use-entity-actions-map';
import { useCommandPaletteGroups } from '@/hooks/core/command-palette/use-groups';
import { useCommandPaletteInteractions } from '@/hooks/core/command-palette/use-interactions';
import { useCommandPaletteItems } from '@/hooks/core/command-palette/use-items';
import { useCommandPaletteLevelStack } from '@/hooks/core/command-palette/use-level-stack';
import { useCommandPaletteSearch } from '@/hooks/core/command-palette/use-search';
import { fetchNextPage } from '@/hooks/core/command-palette/constants';

export function useCommandPalette() {
  const level = useCommandPaletteLevelStack();
  const search = useCommandPaletteSearch({
    currentLevel: level.currentLevel,
    initialAutoOpenQuery: level.initialAutoOpenQuery,
    autoOpenBypassConsumedRef: level.autoOpenBypassConsumedRef
  });
  const data = useCommandPaletteData({
    currentLevel: level.currentLevel,
    canShowGlobalSearch: search.canShowGlobalSearch,
    effectiveRootSearch: search.effectiveRootSearch,
    debouncedPatientsSearch: search.debouncedPatientsSearch,
    debouncedStaffSearch: search.debouncedStaffSearch,
    debouncedSalesSearch: search.debouncedSalesSearch,
    debouncedEntityListSearch: search.debouncedEntityListSearch,
    entityListBucket: search.entityListBucket
  });
  const entityActionsByType = useCommandPaletteEntityActionsMap();
  const items = useCommandPaletteItems({
    currentLevel: level.currentLevel,
    unifiedData: data.unifiedData,
    salesInvoices: data.salesInvoices,
    canShowGlobalSearch: search.canShowGlobalSearch,
    entityListBucket: search.entityListBucket,
    entityActionsByType,
    close: level.close,
    navigateToPatient: level.navigateToPatient,
    openPatientTabsLevel: level.openPatientTabsLevel,
    navigateToStaffMember: level.navigateToStaffMember
  });
  const groupsState = useCommandPaletteGroups({
    currentLevel: level.currentLevel,
    levelNavigators: level.levelNavigators,
    canShowGlobalSearch: search.canShowGlobalSearch,
    isSearchTransitioning: search.isSearchTransitioning,
    isFetchingVisibleResults: data.isFetchingVisibleResults,
    isWaitingForSearchData: data.isWaitingForSearchData,
    levelRetentionKey: level.levelRetentionKey,
    patientsGroupItems: items.patientsGroupItems,
    globalPatientsItems: items.globalPatientsItems,
    staffGroupItems: items.staffGroupItems,
    globalStaffItems: items.globalStaffItems,
    entityListItems: items.entityListItems,
    globalEntityGroups: items.globalEntityGroups,
    settingsGroupItems: items.settingsGroupItems,
    salesGroupItems: items.salesGroupItems,
    patientTabsGroupItems: items.patientTabsGroupItems,
    deepSearchConfigs: items.deepSearchConfigs
  });
  const interactions = useCommandPaletteInteractions({
    flatItems: groupsState.flatItems,
    selectedIdRef: level.selectedIdRef,
    close: level.close,
    goBack: level.goBack,
    canGoBack: level.canGoBack,
    currentLevelQueryLength: level.currentLevel.query.length
  });

  return {
    query: level.currentLevel.query,
    setQuery: level.setQuery,
    groups: groupsState.groups,
    hasResults: groupsState.hasResults,
    hasRawResults: groupsState.hasRawResults,
    selectionRestoreKey: level.selectionRestore.key,
    selectionRestoreSelectedId: level.selectionRestore.selectedId,
    onSelectedIdChange: interactions.onSelectedIdChange,
    onSelectedItemIntent: interactions.onSelectedItemIntent,
    onItemIntent: interactions.onItemIntent,
    subLevelItemIds: groupsState.subLevelItemIds,
    onSelectItem: interactions.onSelectItem,
    isFetching: data.isFetching,
    isFetchingVisibleResults: data.isFetchingVisibleResults,
    isResolvingVisibleResults: groupsState.isResolvingVisibleResults,
    isFetchingNextPage: false,
    hasNextPage: false,
    fetchNextPage,
    breadcrumb: items.breadcrumb,
    canGoBack: level.canGoBack,
    goBack: level.goBack,
    openSubLevel: interactions.openSubLevel,
    drillInKey: interactions.drillInKey,
    backKey: interactions.backKey,
    listScrollRestorationKey: level.listScrollRestorationKey,
    listScrollTop: level.listScrollTop,
    saveCurrentLevelScrollTop: level.saveCurrentLevelScrollTop,
    onKeyDown: interactions.onKeyDown
  };
}

export type CommandPaletteHook = ReturnType<typeof useCommandPalette>;
