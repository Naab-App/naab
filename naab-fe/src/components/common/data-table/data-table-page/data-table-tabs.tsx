import { hooks as savedFiltersHooks } from '@/lib/convex/data/saved-filters';
import type { SavedFilterResponse } from '@/lib/convex/data/saved-filters';
import { type Tab, Tabs } from '@/components/common/custom-tabs';
import {
  type SavedFilterActivationSource,
  useOptionalAdvancedFiltersSelector
} from '@/hooks/common/advanced-filters';
import type { DataTablePageResult } from '@/hooks/common/data-table-page';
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

export function resolveDataTableSavedFilterTabValue(
  savedFilter: SavedFilterLabelInput
): string {
  return `${SAVED_FILTER_TAB_PREFIX}${savedFilter.id}`;
}

export function resolveDataTableSavedFilterLabel(
  savedFilter: SavedFilterLabelInput | null
): string | undefined {
  return savedFilter?.name;
}

export function shouldClearSavedFilterOnTabChange(
  source: SavedFilterActivationSource | null
): boolean {
  return source === 'tab';
}

export function resolveDataTableTabs(props: {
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

function loadSavedFilterTab<TData>(
  savedFilter: SavedFilterResponse,
  dataTablePage: DataTablePageResult<TData>
): void {
  const filterData = resolveSavedFilterData(savedFilter.filterData);
  if (!filterData.root) {
    return;
  }

  dataTablePage.advancedFilters?.loadFilter(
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
  const { labels, tabsConfig, tabsDataTable } = props.dataTablePage;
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

  if (!tabsConfig) {
    return null;
  }

  const tabs = resolveDataTableTabs({
    tabs: tabsConfig.tabs,
    savedFilters: savedFiltersQuery.data ?? [],
    activeSavedFilter: savedFilter
  });
  const activeTab = savedFilter
    ? resolveDataTableSavedFilterTabValue(savedFilter)
    : tabsDataTable.tabFilter;

  return (
    <Tabs
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={(value) => {
        if (value === activeTab) {
          return;
        }
        const savedFilterId = resolveSavedFilterIdFromTabValue(value);
        if (savedFilterId) {
          const nextSavedFilter = savedFiltersQuery.data?.find(
            (filter) => filter.id === savedFilterId
          );
          if (nextSavedFilter) {
            loadSavedFilterTab(nextSavedFilter, props.dataTablePage);
          }

          return;
        }
        if (shouldClearSavedFilterOnTabChange(savedFilterSource)) {
          props.dataTablePage.advancedFilters?.clearAll();
        } else {
          props.dataTablePage.advancedFilters?.setSavedFilter(null);
        }
        tabsDataTable.handleTabChange(value);
      }}
      onTabHover={props.onTabHover}
      allLabel={labels?.allTabLabel}
      tabMinWidth={tabsConfig.tabMinWidth}
      tabMaxWidth={tabsConfig.tabMaxWidth}
      showAllTab
    />
  );
}
