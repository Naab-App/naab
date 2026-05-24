import { useCallback, useMemo } from 'react';
import { hooks as savedFiltersHooks } from '@/lib/convex/data/saved-filters';
import type { SavedFilterResponse } from '@/lib/convex/data/saved-filters';
import { type Tab, Tabs } from '@/components/common/custom-tabs';
import {
  type AdvancedFiltersResultHook,
  useOptionalAdvancedFiltersSelector
} from '@/hooks/common/advanced-filters';
import type { DataTablePageResult } from '@/hooks/common/data-table-page';
import { resolveSavedFilterData } from '@/utils/common/saved-filter-data';

const SAVED_FILTER_TAB_PREFIX = 'saved-filter:';

interface DataTableTabsProps<TData> {
  dataTablePage: DataTablePageResult<TData>;
  onTabHover?: (value: string) => void;
}

type SavedFilterTabRef = Pick<SavedFilterResponse, 'id' | 'name'>;

function savedFilterTabValue(savedFilter: SavedFilterTabRef): string {
  return `${SAVED_FILTER_TAB_PREFIX}${savedFilter.id}`;
}

function savedFilterIdFromTabValue(value: string): string | undefined {
  if (!value.startsWith(SAVED_FILTER_TAB_PREFIX)) {
    return undefined;
  }

  return value.slice(SAVED_FILTER_TAB_PREFIX.length);
}

function buildTabsWithSavedFilters(
  baseTabs: Tab[],
  savedFilters: SavedFilterTabRef[],
  activeSavedFilter: SavedFilterTabRef | null
): Tab[] {
  const merged = new Map(savedFilters.map((filter) => [filter.id, filter]));
  if (activeSavedFilter) {
    merged.set(activeSavedFilter.id, activeSavedFilter);
  }
  if (merged.size === 0) {
    return baseTabs;
  }

  return [
    ...baseTabs,
    ...Array.from(merged.values(), (filter) => ({
      label: filter.name,
      value: savedFilterTabValue(filter)
    }))
  ];
}

function applySavedFilterTab(
  savedFilter: SavedFilterResponse,
  advancedFilters: AdvancedFiltersResultHook | undefined
): void {
  const filterData = resolveSavedFilterData(savedFilter.filterData);
  if (!filterData.root) {
    return;
  }

  advancedFilters?.loadFilter(
    filterData.root,
    { id: savedFilter.id, name: savedFilter.name },
    filterData.context,
    'tab'
  );
}

export function DataTableTabs<TData>(props: DataTableTabsProps<TData>) {
  const { labels, tabsConfig, tabsDataTable, advancedFilters } =
    props.dataTablePage;
  const savedFilter = useOptionalAdvancedFiltersSelector(
    advancedFilters,
    (snapshot) => snapshot.savedFilter,
    null
  );
  const feature = useOptionalAdvancedFiltersSelector(
    advancedFilters,
    (snapshot) => snapshot.feature,
    undefined
  );
  const savedFilterSource = useOptionalAdvancedFiltersSelector(
    advancedFilters,
    (snapshot) => snapshot.savedFilterSource,
    null
  );
  const savedFiltersQuery = savedFiltersHooks.useGetSavedFilters(
    feature ? { feature } : undefined
  );
  const configuredTabs = tabsConfig?.tabs;
  const savedFilters = savedFiltersQuery.data as SavedFilterResponse[] | undefined;
  const tabs = useMemo(() => {
    if (!configuredTabs) {
      return [];
    }

    return buildTabsWithSavedFilters(
      configuredTabs,
      savedFilters ?? [],
      savedFilter
    );
  }, [configuredTabs, savedFilter, savedFilters]);
  const activeTab = savedFilter
    ? savedFilterTabValue(savedFilter)
    : tabsDataTable.tabFilter;
  const handleTabChange = useCallback(
    (value: string) => {
      if (value === activeTab) {
        return;
      }
      const savedFilterId = savedFilterIdFromTabValue(value);
      if (savedFilterId) {
        const nextSavedFilter = savedFilters?.find(
          (filter) => filter.id === savedFilterId
        );
        if (nextSavedFilter) {
          applySavedFilterTab(nextSavedFilter, advancedFilters);
        }

        return;
      }
      if (savedFilterSource !== null) {
        advancedFilters?.clearAll();
      } else {
        advancedFilters?.setSavedFilter(null);
      }
      tabsDataTable.handleTabChange(value);
    },
    [
      activeTab,
      advancedFilters,
      savedFilterSource,
      savedFilters,
      tabsDataTable.handleTabChange
    ]
  );

  if (!tabsConfig) {
    return null;
  }

  return (
    <Tabs
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={handleTabChange}
      onTabHover={props.onTabHover}
      allLabel={labels?.allTabLabel}
      tabMinWidth={tabsConfig.tabMinWidth}
      tabMaxWidth={tabsConfig.tabMaxWidth}
      showAllTab
    />
  );
}
