import { useCallback, useMemo, useState } from 'react';
import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import { convexQueryOptions } from '@/lib/convex/query-options';
import type { FileRouteTypes } from '@/routeTree.gen';
import { useQuery } from '@tanstack/react-query';
import type { FunctionReference } from 'convex/server';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import {
  type PaginatedListResponse,
  useResolvedPaginatedQueryData
} from '@/hooks/common/resolved-paginated-query-data';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import type { ColumnSortMapping, TableSortHook } from '@/hooks/common/sorting';
import { useTableSort } from '@/hooks/common/sorting';
import { useUrlFilterSync } from '@/hooks/common/url-filter-sync';
import { useUrlTabFilter } from '@/hooks/common/url-tab-filter';
import { combineSerializedBackendFilters } from '@/utils/common/filter-serializer';

type Route = FileRouteTypes['fullPaths'];

type ListOrPaginated<TItem> = PaginatedListResponse<TItem> | { data: TItem[] };

type TablePageQueryFn<
  TQueryParams extends Record<string, unknown>,
  TItem
> = FunctionReference<'query', 'public', TQueryParams, ListOrPaginated<TItem>>;

function coerceToPaginatedListResponse<TItem>(
  value: ListOrPaginated<TItem> | undefined
): PaginatedListResponse<TItem> | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (
    'meta' in value &&
    value.meta !== null &&
    typeof value.meta === 'object' &&
    'total' in value.meta
  ) {
    return value as PaginatedListResponse<TItem>;
  }
  const rows = (value as { data: TItem[] }).data ?? [];

  return {
    data: rows,
    meta: {
      total: rows.length,
      page: 1,
      limit: rows.length > 0 ? rows.length : 100,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false
    }
  };
}

export function resolveSavedFilterTabContext<TTab extends string>(
  context: Record<string, unknown> | undefined
): TTab | undefined {
  const tabFilter = context?.tabFilter;

  return typeof tabFilter === 'string' ? (tabFilter as TTab) : undefined;
}

interface UseTablePageQueryConfig<
  TQueryParams extends Record<string, unknown>,
  TItem,
  TTab extends string,
  TSortBy extends string
> {
  route: { to: Route };
  defaultTab: TTab;
  currentTab: string | undefined;
  currentFilters: string | undefined;
  filterFields: FilterFieldDefinition[];
  feature: string;
  columnSortMapping: ColumnSortMapping<TSortBy>;
  query: TablePageQueryFn<TQueryParams, TItem>;
  tabToParams: (tab: TTab) => Partial<TQueryParams>;
  extraParams?: Partial<TQueryParams>;
  sourceQueryParams?: TQueryParams;
  enabled?: boolean;
}

export interface TablePageQueryResultHook<
  TQueryParams extends Record<string, unknown>,
  TItem,
  TTab extends string
> {
  queryParams: TQueryParams;
  data: PaginatedListResponse<TItem>;
  isLoading: boolean;
  isFetching: boolean;
  tabFilter: TTab;
  onTabFilterChange: (value: TTab) => void;
  advancedFilters: AdvancedFiltersResultHook;
  onSearchChange: (value: string) => void;
  tableSort: TableSortHook;
  isSourceEmpty?: boolean;
}

export function useTablePageQuery<
  TQueryParams extends Record<string, unknown>,
  TItem,
  TTab extends string,
  TSortBy extends string
>(
  config: UseTablePageQueryConfig<TQueryParams, TItem, TTab, TSortBy>
): TablePageQueryResultHook<TQueryParams, TItem, TTab> {
  const [search, setSearch] = useState<string>('');
  const tableSort = useTableSort(config.columnSortMapping);

  const urlTab = useUrlTabFilter<TTab>({
    to: config.route.to,
    defaultTab: config.defaultTab,
    currentTab: config.currentTab
  });

  const { onFiltersChange } = useUrlFilterSync({ to: config.route.to });
  const savedFilterContext = useMemo(
    () => ({ tabFilter: urlTab.tabFilter }),
    [urlTab.tabFilter]
  );
  const handleSavedFilterContextLoad = useCallback(
    (context: Record<string, unknown>) => {
      const nextTab = resolveSavedFilterTabContext<TTab>(context);
      if (!nextTab || nextTab === urlTab.tabFilter) {
        return;
      }

      urlTab.onTabFilterChange(nextTab);
    },
    [urlTab.onTabFilterChange, urlTab.tabFilter]
  );

  const tableFilters = useServerAdvancedFilters({
    fields: config.filterFields,
    feature: config.feature,
    initialFilterParam: config.currentFilters,
    onFiltersChange,
    savedFilterContext,
    onSavedFilterContextLoad: handleSavedFilterContextLoad
  });

  const queryParams = useMemo(() => {
    const tabParams = config.tabToParams(urlTab.tabFilter);
    const tabParamsRecord = tabParams as Record<string, unknown>;
    const tabFilterSerialized =
      typeof tabParamsRecord.filter === 'string'
        ? tabParamsRecord.filter
        : undefined;
    const { filter: _omitTabFilter, ...tabRest } = tabParamsRecord;

    const merged: Record<string, unknown> = {
      ...(config.extraParams as Record<string, unknown> | undefined),
      ...tabRest
    };
    if (search) {
      merged.search = search;
    }
    const combinedFilter = combineSerializedBackendFilters([
      tableFilters.serializedFilter,
      tabFilterSerialized
    ]);
    if (combinedFilter) {
      merged.filter = combinedFilter;
    }
    if (tableSort.sortParams.sortBy) {
      merged.sortBy = tableSort.sortParams.sortBy;
      merged.sortOrder = tableSort.sortParams.sortOrder;
    }

    return merged as TQueryParams;
  }, [
    config.extraParams,
    config.tabToParams,
    urlTab.tabFilter,
    search,
    tableFilters.serializedFilter,
    tableSort.sortParams
  ]);

  const queryFn = config.query as unknown as FunctionReference<
    'query',
    'public',
    Record<string, unknown>,
    ListOrPaginated<TItem>
  >;
  const isEnabled = config.enabled ?? true;
  const queryOptions = convexQueryOptions(
    queryFn,
    isEnabled ? queryParams : 'skip'
  );
  const query = useQuery({
    ...queryOptions
  });
  const sourceQueryOptions = convexQueryOptions(
    queryFn,
    isEnabled && config.sourceQueryParams !== undefined
      ? config.sourceQueryParams
      : 'skip'
  );
  const sourceQuery = useQuery({
    ...sourceQueryOptions
  });
  const rawData = query.data;
  const isLoading = isEnabled && query.isPending;
  const normalizedRaw = coerceToPaginatedListResponse<TItem>(rawData);
  const normalizedSource = coerceToPaginatedListResponse<TItem>(
    sourceQuery.data
  );
  const data = useResolvedPaginatedQueryData<TItem>(
    normalizedRaw,
    isLoading,
    isEnabled
  );

  return {
    queryParams,
    data,
    isLoading,
    isFetching: isEnabled && query.isFetching,
    tabFilter: urlTab.tabFilter,
    onTabFilterChange: urlTab.onTabFilterChange,
    advancedFilters: tableFilters.advancedFilters,
    onSearchChange: setSearch,
    tableSort,
    isSourceEmpty:
      normalizedSource === undefined
        ? undefined
        : normalizedSource.meta.total === 0
  };
}
