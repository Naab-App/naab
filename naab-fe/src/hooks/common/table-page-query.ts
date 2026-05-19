import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import { queryClient } from '@/lib/convex/client';
import { convexQueryOptions } from '@/lib/convex/query-options';
import type { FileRouteTypes } from '@/routeTree.gen';
import { useQuery } from '@tanstack/react-query';
import type { SortingState } from '@tanstack/react-table';
import type { FunctionReference } from 'convex/server';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import type { ServerPaginationConfig } from '@/hooks/common/data-table';
import {
  type PaginatedListResponse,
  useResolvedPaginatedQueryData
} from '@/hooks/common/resolved-paginated-query-data';
import { useServerAdvancedFilters } from '@/hooks/common/server-advanced-filters';
import type {
  ColumnSortMapping,
  TableSortHook,
  TableSortParams
} from '@/hooks/common/sorting';
import { useTableSort } from '@/hooks/common/sorting';
import { useUrlFilterSync } from '@/hooks/common/url-filter-sync';
import { useUrlTabFilter } from '@/hooks/common/url-tab-filter';
import { combineSerializedBackendFilters } from '@/utils/common/filter-serializer';

type Route = FileRouteTypes['fullPaths'];
const EMPTY_SORT_PARAMS: TableSortParams = {};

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

function hasPaginationParams(
  value: Partial<Record<string, unknown>> | undefined
): boolean {
  return value !== undefined && ('page' in value || 'limit' in value);
}

function isActiveConvexQueryKey(
  queryKey: readonly unknown[]
): queryKey is readonly ['convexQuery', unknown, Record<string, unknown>] {
  return queryKey[0] === 'convexQuery' && queryKey[2] !== 'skip';
}

function resolveSavedFilterTabContext<TTab extends string>(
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
  serverPagination?: boolean;
  enabled?: boolean;
}

interface TablePageQueryResultHook<
  TQueryParams extends Record<string, unknown>,
  TItem,
  TTab extends string,
  TSortBy extends string
> {
  queryParams: TQueryParams;
  data: PaginatedListResponse<TItem>;
  isLoading: boolean;
  isFetching: boolean;
  tabFilter: TTab;
  onTabFilterChange: (value: TTab) => void;
  advancedFilters: AdvancedFiltersResultHook;
  onSearchChange: (value: string) => void;
  tableSort: TableSortHook<TSortBy>;
  serverPagination?: ServerPaginationConfig;
  isSourceEmpty?: boolean;
}

export function useTablePageQuery<
  TQueryParams extends Record<string, unknown>,
  TItem,
  TTab extends string,
  TSortBy extends string
>(
  config: UseTablePageQueryConfig<TQueryParams, TItem, TTab, TSortBy>
): TablePageQueryResultHook<TQueryParams, TItem, TTab, TSortBy> {
  const configuredExtraParams = config.extraParams as
    | Record<string, unknown>
    | undefined;
  const configuredSourceQueryParams = config.sourceQueryParams as
    | Record<string, unknown>
    | undefined;
  const isServerPaginationEnabled =
    config.serverPagination ??
    (hasPaginationParams(configuredExtraParams) ||
      hasPaginationParams(configuredSourceQueryParams));
  const initialPage =
    typeof configuredExtraParams?.page === 'number'
      ? configuredExtraParams.page
      : 1;
  const initialPageSize =
    typeof configuredExtraParams?.limit === 'number'
      ? configuredExtraParams.limit
      : 10;
  const [search, setSearch] = useState<string>('');
  const [page, setPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [clientSortableQueryKey, setClientSortableQueryKey] = useState<
    string | null
  >(null);
  const tableSort = useTableSort(config.columnSortMapping);

  const urlTab = useUrlTabFilter<TTab>({
    to: config.route.to,
    defaultTab: config.defaultTab,
    currentTab: config.currentTab
  });

  const { onFiltersChange } = useUrlFilterSync({ to: config.route.to });
  const handleFiltersChange = useCallback(
    (encoded: string | undefined) => {
      setPage(1);
      onFiltersChange(encoded);
    },
    [onFiltersChange]
  );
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

      setPage(1);
      urlTab.onTabFilterChange(nextTab);
    },
    [urlTab.onTabFilterChange, urlTab.tabFilter]
  );
  const handleTabFilterChange = useCallback(
    (value: TTab) => {
      setPage(1);
      urlTab.onTabFilterChange(value);
    },
    [urlTab.onTabFilterChange]
  );

  const tableFilters = useServerAdvancedFilters({
    fields: config.filterFields,
    feature: config.feature,
    initialFilterParam: config.currentFilters,
    onFiltersChange: handleFiltersChange,
    savedFilterContext,
    onSavedFilterContextLoad: handleSavedFilterContextLoad
  });

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, []);

  const handleSortingChange = useCallback(
    (sorting: SortingState) => {
      setPage(1);
      tableSort.onSortingChange(sorting);
    },
    [tableSort.onSortingChange]
  );

  const baseQueryParams = useMemo(() => {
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
    if (isServerPaginationEnabled) {
      merged.page = page;
      merged.limit = pageSize;
    }
    const combinedFilter = combineSerializedBackendFilters([
      tableFilters.serializedFilter,
      tabFilterSerialized
    ]);
    if (combinedFilter) {
      merged.filter = combinedFilter;
    }

    return merged as TQueryParams;
  }, [
    config.extraParams,
    config.tabToParams,
    urlTab.tabFilter,
    search,
    page,
    pageSize,
    isServerPaginationEnabled,
    tableFilters.serializedFilter
  ]);
  const baseQueryKey = useMemo(
    () => JSON.stringify(baseQueryParams),
    [baseQueryParams]
  );
  const canSortCurrentQueryLocally =
    isServerPaginationEnabled && clientSortableQueryKey === baseQueryKey;
  const effectiveSortParams: TableSortParams<TSortBy> =
    canSortCurrentQueryLocally
      ? (EMPTY_SORT_PARAMS as TableSortParams<TSortBy>)
      : tableSort.sortParams;
  const queryParams = useMemo(() => {
    if (!effectiveSortParams.sortBy) {
      return baseQueryParams;
    }

    return {
      ...(baseQueryParams as Record<string, unknown>),
      sortBy: effectiveSortParams.sortBy,
      sortOrder: effectiveSortParams.sortOrder
    } as unknown as TQueryParams;
  }, [baseQueryParams, effectiveSortParams]);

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
  const canUseMainCache =
    isEnabled && isActiveConvexQueryKey(queryOptions.queryKey);
  const cachedMainData = canUseMainCache
    ? (queryClient.getQueryData(queryOptions.queryKey) as
        | ListOrPaginated<TItem>
        | undefined)
    : undefined;
  const cachedMainUpdatedAt = canUseMainCache
    ? queryClient.getQueryState(queryOptions.queryKey)?.dataUpdatedAt
    : undefined;
  const query = useQuery({
    ...queryOptions,
    ...(cachedMainData !== undefined
      ? {
          initialData: cachedMainData,
          ...(cachedMainUpdatedAt !== undefined
            ? { initialDataUpdatedAt: cachedMainUpdatedAt }
            : {})
        }
      : {})
  });
  const sourceQueryOptions = convexQueryOptions(
    queryFn,
    isEnabled && config.sourceQueryParams !== undefined
      ? config.sourceQueryParams
      : 'skip'
  );
  const canUseSourceCache =
    isEnabled && isActiveConvexQueryKey(sourceQueryOptions.queryKey);
  const cachedSourceData = canUseSourceCache
    ? (queryClient.getQueryData(sourceQueryOptions.queryKey) as
        | ListOrPaginated<TItem>
        | undefined)
    : undefined;
  const cachedSourceUpdatedAt = canUseSourceCache
    ? queryClient.getQueryState(sourceQueryOptions.queryKey)?.dataUpdatedAt
    : undefined;
  const sourceQuery = useQuery({
    ...sourceQueryOptions,
    ...(cachedSourceData !== undefined
      ? {
          initialData: cachedSourceData,
          ...(cachedSourceUpdatedAt !== undefined
            ? { initialDataUpdatedAt: cachedSourceUpdatedAt }
            : {})
        }
      : {})
  });
  const rawData = query.data;
  const isLoading =
    isEnabled && query.isPending && cachedMainData === undefined;
  const normalizedRaw = coerceToPaginatedListResponse<TItem>(rawData);
  const normalizedSource = coerceToPaginatedListResponse<TItem>(
    sourceQuery.data
  );
  const data = useResolvedPaginatedQueryData<TItem>(
    normalizedRaw,
    isLoading,
    isEnabled
  );
  const hasCompleteLocalData =
    isServerPaginationEnabled && data.data.length >= data.meta.total;

  useEffect(() => {
    if (!isServerPaginationEnabled) {
      setClientSortableQueryKey((current) =>
        current === null ? current : null
      );

      return;
    }
    if (isLoading) {
      return;
    }
    if (hasCompleteLocalData) {
      setClientSortableQueryKey((current) =>
        current === baseQueryKey ? current : baseQueryKey
      );

      return;
    }

    setClientSortableQueryKey((current) =>
      current === baseQueryKey ? null : current
    );
  }, [
    baseQueryKey,
    hasCompleteLocalData,
    isLoading,
    isServerPaginationEnabled
  ]);

  const serverPagination = useMemo<ServerPaginationConfig | undefined>(
    () =>
      isServerPaginationEnabled
        ? {
            page: data.meta.page,
            pageSize: data.meta.limit,
            total: data.meta.total,
            onPageChange: (nextPage) => setPage(nextPage),
            onPageSizeChange: (nextPageSize) => {
              setPageSize(nextPageSize);
              setPage(1);
            }
          }
        : undefined,
    [
      data.meta.limit,
      data.meta.page,
      data.meta.total,
      isServerPaginationEnabled
    ]
  );
  const exposedTableSort = useMemo<TableSortHook<TSortBy>>(
    () => ({
      ...tableSort,
      sortParams: effectiveSortParams,
      onSortingChange: handleSortingChange
    }),
    [effectiveSortParams, handleSortingChange, tableSort]
  );

  return {
    queryParams,
    data,
    isLoading,
    isFetching: isEnabled && query.isFetching,
    tabFilter: urlTab.tabFilter,
    onTabFilterChange: handleTabFilterChange,
    advancedFilters: tableFilters.advancedFilters,
    onSearchChange: handleSearchChange,
    tableSort: exposedTableSort,
    serverPagination,
    isSourceEmpty:
      normalizedSource === undefined
        ? undefined
        : normalizedSource.meta.total === 0
  };
}
