import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { hooks as savedFiltersHooks } from '@/lib/convex/data/saved-filters';
import type { SavedFilterResponse } from '@/lib/convex/data/saved-filters';
import type { Tab } from '@/@types/common/components/custom-tabs';
import { Tabs } from '@/components/common/custom-tabs';
import {
  type SavedFilterActivationSource,
  useOptionalAdvancedFiltersSelector
} from '@/hooks/common/advanced-filters';
import type { DataTablePageResult } from '@/@types/common/components/data-table/data-table-page';
import { resolveSavedFilterData } from '@/utils/common/saved-filter-data';

const SAVED_FILTER_TAB_PREFIX = 'saved-filter:';

interface DataTableTabsProps<TData> {
  dataTablePage: DataTablePageResult<TData>;
  onTabHover?: (value: string) => void;
}

interface SavedFilterLabelInput {
  id: string;
  name: string;
}

function resolveDataTableSavedFilterTabValue(
  savedFilter: SavedFilterLabelInput
): string {
  return `${SAVED_FILTER_TAB_PREFIX}${savedFilter.id}`;
}

function shouldClearSavedFilterOnTabChange(
  source: SavedFilterActivationSource | null
): boolean {
  return source !== null;
}

function resolveDataTableTabs(props: {
  tabs: Tab[];
  savedFilters: SavedFilterLabelInput[];
  activeSavedFilter: SavedFilterLabelInput | null;
}): Tab[] {
  const savedFiltersById = new Map<string, SavedFilterLabelInput>();
  for (const savedFilter of props.savedFilters) {
    savedFiltersById.set(savedFilter.id, savedFilter);
  }
  if (props.activeSavedFilter) {
    savedFiltersById.set(props.activeSavedFilter.id, props.activeSavedFilter);
  }
  const savedFilters = Array.from(savedFiltersById.values());
  if (savedFilters.length === 0) {
    return props.tabs;
  }

  return [
    ...props.tabs,
    ...savedFilters.map((savedFilter) => ({
      label: savedFilter.name,
      value: resolveDataTableSavedFilterTabValue(savedFilter)
    }))
  ];
}

function resolveSavedFilterIdFromTabValue(value: string): string | undefined {
  return value.startsWith(SAVED_FILTER_TAB_PREFIX)
    ? value.slice(SAVED_FILTER_TAB_PREFIX.length)
    : undefined;
}

function loadSavedFilterTab(
  savedFilter: SavedFilterResponse,
  advancedFilters: DataTablePageResult<unknown>['advancedFilters']
): void {
  const filterData = resolveSavedFilterData(savedFilter.filterData);
  if (!filterData.root) {
    return;
  }

  advancedFilters?.loadFilter(
    filterData.root,
    {
      id: savedFilter.id,
      name: savedFilter.name
    },
    filterData.context,
    'tab'
  );
}

export function DataTableTabs<TData>(props: DataTableTabsProps<TData>) {
  const { t } = useTranslation();
  const { labels, tabsConfig, tabsDataTable } = props.dataTablePage;
  const advancedFilters = props.dataTablePage.advancedFilters;
  const savedFilter = useOptionalAdvancedFiltersSelector(
    props.dataTablePage.advancedFilters,
    (snapshot) => snapshot.savedFilter,
    null
  );
  const feature = useOptionalAdvancedFiltersSelector(
    props.dataTablePage.advancedFilters,
    (snapshot) => snapshot.feature,
    undefined
  );
  const savedFilterSource = useOptionalAdvancedFiltersSelector(
    props.dataTablePage.advancedFilters,
    (snapshot) => snapshot.savedFilterSource,
    null
  );
  const savedFiltersQuery = savedFiltersHooks.useGetSavedFilters(
    feature ? { feature } : undefined
  );
  const configuredTabs = tabsConfig?.tabs;
  const savedFilters = savedFiltersQuery.data;
  const tabs = useMemo(() => {
    if (!configuredTabs) {
      return [];
    }

    return resolveDataTableTabs({
      tabs: configuredTabs,
      savedFilters: savedFilters ?? [],
      activeSavedFilter: savedFilter
    });
  }, [configuredTabs, savedFilter, savedFilters]);
  const activeTab = savedFilter
    ? resolveDataTableSavedFilterTabValue(savedFilter)
    : tabsDataTable.tabFilter;
  const handleDataTableTabChange = tabsDataTable.handleTabChange;
  const handleTabChange = useCallback(
    (value: string) => {
      if (value === activeTab) {
        return;
      }
      const savedFilterId = resolveSavedFilterIdFromTabValue(value);
      if (savedFilterId) {
        const nextSavedFilter = savedFilters?.find(
          (filter) => filter.id === savedFilterId
        );
        if (nextSavedFilter) {
          loadSavedFilterTab(nextSavedFilter, advancedFilters);
        }

        return;
      }
      if (shouldClearSavedFilterOnTabChange(savedFilterSource)) {
        advancedFilters?.clearAll();
      } else {
        advancedFilters?.setSavedFilter(null);
      }
      handleDataTableTabChange(value);
    },
    [
      activeTab,
      advancedFilters,
      handleDataTableTabChange,
      savedFilterSource,
      savedFilters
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
      allLabel={labels?.allTabLabel ?? t('common.filters.all')}
      tabMinWidth={tabsConfig.tabMinWidth}
      tabMaxWidth={tabsConfig.tabMaxWidth}
      showAllTab={true}
    />
  );
}
