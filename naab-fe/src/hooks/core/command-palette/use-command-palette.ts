import { useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useCommandPaletteEntityActionsMap } from '@/hooks/core/command-palette/use-entity-actions-map';
import { getCommandPaletteLevelRetentionKey } from '@/hooks/core/command-palette/helpers';
import { useCommandPaletteGroups } from '@/hooks/core/command-palette/use-groups';
import { useCommandPaletteInteractions } from '@/hooks/core/command-palette/use-interactions';
import { useCommandPaletteItems } from '@/hooks/core/command-palette/use-items';
import { useCommandPaletteLevelStack } from '@/hooks/core/command-palette/use-level-stack';
import { useCommandPaletteSearch } from '@/hooks/core/command-palette/use-search';
import { getCommandPaletteBreadcrumb } from '@/utils/core/command-palette/item-builders';
export function useCommandPalette() {
  const { t } = useTranslation();
  const levelStack = useCommandPaletteLevelStack();
  const search = useCommandPaletteSearch({
    currentLevel: levelStack.currentLevel,
    initialAutoOpenQuery: levelStack.initialAutoOpenQuery,
    autoOpenBypassConsumedRef: levelStack.autoOpenBypassConsumedRef
  });
  const entityActionsByType = useCommandPaletteEntityActionsMap();

  const items = useCommandPaletteItems({
    currentLevel: levelStack.currentLevel,
    unifiedData: search.unifiedData,
    salesInvoicesData: search.salesInvoicesData,
    entityListBucket: search.entityListBucket,
    canShowGlobalSearch: search.canShowGlobalSearch,
    close: levelStack.close,
    openPatientTabsLevel: levelStack.openPatientTabsLevel,
    navigateToPatient: levelStack.navigateToPatient,
    navigateToStaffMember: levelStack.navigateToStaffMember,
    entityActionsByType
  });

  const groupsState = useCommandPaletteGroups({
    currentLevel: levelStack.currentLevel,
    levelNavigators: levelStack.levelNavigators,
    canShowGlobalSearch: search.canShowGlobalSearch,
    patientsGroupItems: items.patientsGroupItems,
    globalPatientsItems: items.globalPatientsItems,
    staffGroupItems: items.staffGroupItems,
    globalStaffItems: items.globalStaffItems,
    entityListItems: items.entityListItems,
    globalEntityGroups: items.globalEntityGroups,
    settingsGroupItems: items.settingsGroupItems,
    salesGroupItems: items.salesGroupItems,
    patientTabsGroupItems: items.patientTabsGroupItems,
    deepSearchConfigs: items.deepSearchConfigs,
    isSearchTransitioning: search.isSearchTransitioning,
    isFetchingVisibleResults: search.isFetchingVisibleResults,
    isWaitingForSearchData: search.isWaitingForSearchData
  });

  const currentQueryLengthRef = useRef(levelStack.currentLevel.query.length);
  currentQueryLengthRef.current = levelStack.currentLevel.query.length;

  const interactions = useCommandPaletteInteractions({
    close: levelStack.close,
    canGoBack: levelStack.canGoBack,
    goBack: levelStack.goBack,
    flatItems: groupsState.flatItems,
    selectedIdRef: levelStack.selectedIdRef,
    currentQueryLengthRef
  });

  const breadcrumb = useMemo(
    () => getCommandPaletteBreadcrumb(levelStack.currentLevel, t),
    [levelStack.currentLevel, t]
  );

  const levelRetentionKey = getCommandPaletteLevelRetentionKey(
    levelStack.currentLevel
  );

  return {
    query: levelStack.currentLevel.query,
    setQuery: levelStack.setQuery,
    groups: groupsState.groups,
    hasResults: groupsState.hasResults,
    selectionRestoreKey: levelStack.selectionRestore.key,
    selectionRestoreSelectedId: levelStack.selectionRestore.selectedId,
    onSelectedIdChange: interactions.onSelectedIdChange,
    onSelectedItemIntent: interactions.onSelectedItemIntent,
    onItemIntent: interactions.onItemIntent,
    subLevelItemIds: interactions.subLevelItemIds,
    onSelectItem: interactions.onSelectItem,
    isFetchingVisibleResults: search.isFetchingVisibleResults,
    isResolvingVisibleResults: groupsState.isResolvingVisibleResults,
    breadcrumb,
    canGoBack: levelStack.canGoBack,
    goBack: levelStack.goBack,
    openSubLevel: interactions.openSubLevel,
    drillInKey: interactions.drillInKey,
    backKey: interactions.backKey,
    listScrollRestorationKey: `${levelStack.currentLevelStackIndex}:${levelRetentionKey}:${levelStack.currentLevel.query}`,
    listScrollTop:
      levelStack.levelScrollTopsRef.current[levelStack.currentLevelStackIndex] ??
      0,
    saveCurrentLevelScrollTop: levelStack.saveCurrentLevelScrollTop,
    onKeyDown: interactions.onKeyDown
  };
}
