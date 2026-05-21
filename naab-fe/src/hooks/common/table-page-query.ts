import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import type { ColumnDef } from '@tanstack/react-table';
import { deriveFilterFields } from '@/components/common/data-table/advanced-filters/derive-filter-fields';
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
const SOURCE_EMPTY_IGNORED_QUERY_KEYS = new Set([
  'page',
  'limit',
  'sortBy',
  'sortOrder'
]);

type ListOrPaginated<TItem> = PaginatedListResponse<TItem> | { data: TItem[] };

type TablePageQueryFn<
  TQueryParams extends Record<string, unknown>,
  TItem
> = FunctionReference<'query', 'public', TQueryParams, ListOrPaginated<TItem>>;

function coerceToPaginatedListResponse<TItem>(
  value: ListOrPaginated<TItem> | undefined
): PaginatedListResponse<TItem> | undefined {
  if (value === undefined) return undefined;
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

function getSourceEmptyScope(params: Record<string, unknown>) {
  const scope: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && !SOURCE_EMPTY_IGNORED_QUERY_KEYS.has(key)) {
      scope[key] = value;
    }
  }

  return scope;
}

function stableRecordKey(record: Record<string, unknown>): string {
  return JSON.stringify(
    Object.entries(record).sort(([leftKey], [rightKey]) =>
      leftKey.localeCompare(rightKey)
    )
  );
}

function sourceEmptyScopesMatch(
  mainParams: Record<string, unknown>,
  sourceParams: Record<string, unknown>
): boolean {
  return (
    stableRecordKey(getSourceEmptyScope(mainParams)) ===
    stableRecordKey(getSourceEmptyScope(sourceParams))
  );
}

function convexQueryCacheBootstrap<TData>(
  enabled: boolean,
  queryKey: readonly unknown[]
) {
  if (!enabled || !isActiveConvexQueryKey(queryKey)) return {};
  const initialData = queryClient.getQueryData(queryKey) as TData | undefined;
  if (initialData === undefined) return {};
  const initialDataUpdatedAt =
    queryClient.getQueryState(queryKey)?.dataUpdatedAt;

  return {
    initialData,
    ...(initialDataUpdatedAt !== undefined ? { initialDataUpdatedAt } : {})
  };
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
  /** Explicit filter fields; omit when using columns as the source of truth */
  filterFields?: FilterFieldDefinition[];
  /** Table columns used to derive filter fields when filterFields is omitted */
  columns?: ColumnDef<TItem, unknown>[];
  feature: string;
  columnSortMapping: ColumnSortMapping<TSortBy>;
  query: TablePageQueryFn<TQueryParams, TItem>;
  tabToParams: (tab: TTab) => Partial<TQueryParams>;
  extraParams?: Partial<TQueryParams>;
  sourceScopeParams?: Partial<TQueryParams>;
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
  isError: boolean;
  error: Error | null;
  refetch: () => void;
}

export function useTablePageQuery<
  TQueryParams extends Record<string, unknown>,
  TItem,
  TTab extends string,
  TSortBy extends string
>(
  config: UseTablePageQueryConfig<TQueryParams, TItem, TTab, TSortBy>
): TablePageQueryResultHook<TQueryParams, TItem, TTab, TSortBy> {
  const extraParams = config.extraParams as Record<string, unknown> | undefined;
  const sourceScopeParams = config.sourceScopeParams as
    | Record<string, unknown>
    | undefined;
  const isServerPaginationEnabled =
    config.serverPagination ?? hasPaginationParams(extraParams);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(
    typeof extraParams?.page === 'number' ? extraParams.page : 1
  );
  const [pageSize, setPageSize] = useState(
    typeof extraParams?.limit === 'number' ? extraParams.limit : 10
  );
  const [clientSortableQueryKey, setClientSortableQueryKey] = useState<
    string | null
  >(null);
  const tableSort = useTableSort(config.columnSortMapping);
  const resetPage = useCallback(() => setPage(1), []);

  const urlTab = useUrlTabFilter<TTab>({
    to: config.route.to,
    defaultTab: config.defaultTab,
    currentTab: config.currentTab
  });
  const { onFiltersChange } = useUrlFilterSync({ to: config.route.to });
  const handleFiltersChange = useCallback(
    (encoded: string | undefined) => {
      resetPage();
      onFiltersChange(encoded);
    },
    [onFiltersChange, resetPage]
  );
  const savedFilterContext = useMemo(
    () => ({ tabFilter: urlTab.tabFilter }),
    [urlTab.tabFilter]
  );
  const handleSavedFilterContextLoad = useCallback(
    (context: Record<string, unknown>) => {
      const nextTab =
        typeof context.tabFilter === 'string'
          ? (context.tabFilter as TTab)
          : undefined;
      if (!nextTab || nextTab === urlTab.tabFilter) return;
      resetPage();
      urlTab.onTabFilterChange(nextTab);
    },
    [resetPage, urlTab.onTabFilterChange, urlTab.tabFilter]
  );
  const handleTabFilterChange = useCallback(
    (value: TTab) => {
      resetPage();
      urlTab.onTabFilterChange(value);
    },
    [resetPage, urlTab.onTabFilterChange]
  );

  const resolvedFilterFields = useMemo(
    () =>
      config.filterFields ??
      deriveFilterFields(config.columns ?? [], []),
    [config.filterFields, config.columns]
  );

  const tableFilters = useServerAdvancedFilters({
    fields: resolvedFilterFields,
    feature: config.feature,
    initialFilterParam: config.currentFilters,
    onFiltersChange: handleFiltersChange,
    savedFilterContext,
    onSavedFilterContextLoad: handleSavedFilterContextLoad
  });
  const handleSearchChange = useCallback(
    (value: string) => {
      setSearch(value);
      resetPage();
    },
    [resetPage]
  );
  const handleSortingChange = useCallback(
    (sorting: SortingState) => {
      resetPage();
      tableSort.onSortingChange(sorting);
    },
    [resetPage, tableSort.onSortingChange]
  );

  const baseQueryParams = useMemo(() => {
    const tabRecord = config.tabToParams(urlTab.tabFilter) as Record<
      string,
      unknown
    >;
    const tabFilterSerialized =
      typeof tabRecord.filter === 'string' ? tabRecord.filter : undefined;
    const { filter: _omitTabFilter, ...tabRest } = tabRecord;
    const merged: Record<string, unknown> = {
      ...extraParams,
      ...tabRest,
      ...(search ? { search } : {}),
      ...(isServerPaginationEnabled ? { page, limit: pageSize } : {})
    };
    const combinedFilter = combineSerializedBackendFilters([
      tableFilters.serializedFilter,
      tabFilterSerialized
    ]);
    if (combinedFilter) merged.filter = combinedFilter;

    return merged as TQueryParams;
  }, [
    extraParams,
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
    const { sortBy, sortOrder } = effectiveSortParams;

    return sortBy
      ? ({
          ...(baseQueryParams as Record<string, unknown>),
          sortBy,
          sortOrder
        } as unknown as TQueryParams)
      : baseQueryParams;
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

  const query = useQuery({
    ...queryOptions,
    meta: {
      errorDisplay: 'inline'
    },
    ...convexQueryCacheBootstrap<ListOrPaginated<TItem>>(
      isEnabled,
      queryOptions.queryKey
    )
  });
  const canDeriveSourceEmptyFromMain =
    isEnabled &&
    sourceScopeParams !== undefined &&
    urlTab.tabFilter === config.defaultTab &&
    search === '' &&
    !tableFilters.serializedFilter &&
    sourceEmptyScopesMatch(
      baseQueryParams as Record<string, unknown>,
      sourceScopeParams
    );
  const sourceBaselineParams = useMemo(() => {
    if (sourceScopeParams === undefined) {
      return undefined;
    }

    return {
      ...sourceScopeParams,
      ...(isServerPaginationEnabled ? { page: 1, limit: pageSize } : {})
    } as TQueryParams;
  }, [isServerPaginationEnabled, pageSize, sourceScopeParams]);
  const sourceBaselineQueryOptions = convexQueryOptions(
    queryFn,
    isEnabled &&
      sourceBaselineParams !== undefined &&
      !canDeriveSourceEmptyFromMain
      ? sourceBaselineParams
      : 'skip'
  );
  const sourceBaselineQuery = useQuery({
    ...sourceBaselineQueryOptions,
    meta: {
      errorDisplay: 'silent'
    },
    ...convexQueryCacheBootstrap<ListOrPaginated<TItem>>(
      isEnabled,
      sourceBaselineQueryOptions.queryKey
    )
  });

  const isLoading =
    isEnabled && query.isPending && cachedMainData === undefined;
  const data = useResolvedPaginatedQueryData<TItem>(
    coerceToPaginatedListResponse(query.data),
    isLoading,
    isEnabled,
    query.isError
  );
  const normalizedSource = coerceToPaginatedListResponse(
    sourceBaselineQuery.data
  );
  const hasCompleteLocalData =
    isServerPaginationEnabled &&
    !data.meta.hasNextPage &&
    data.data.length >= data.meta.total;

  useEffect(() => {
    if (!isServerPaginationEnabled) {
      setClientSortableQueryKey((current) =>
        current === null ? current : null
      );

      return;
    }
    if (isLoading) return;
    setClientSortableQueryKey((current) =>
      hasCompleteLocalData
        ? current === baseQueryKey
          ? current
          : baseQueryKey
        : current === baseQueryKey
          ? null
          : current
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
            hasNextPage: data.meta.hasNextPage,
            listScopeKey: baseQueryKey,
            onPageChange: setPage,
            onPageSizeChange: (nextPageSize) => {
              setPageSize(nextPageSize);
              setPage(1);
            }
          }
        : undefined,
    [
      baseQueryKey,
      data.meta.hasNextPage,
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
  const refetch = query.refetch;
  const handleRetry = useCallback(() => {
    void refetch();
  }, [refetch]);

  return {
    queryParams,
    data,
    isLoading,
    isFetching: isEnabled && query.isFetching,
    isError: isEnabled && query.isError,
    error: query.error,
    refetch: handleRetry,
    tabFilter: urlTab.tabFilter,
    onTabFilterChange: handleTabFilterChange,
    advancedFilters: tableFilters.advancedFilters,
    onSearchChange: handleSearchChange,
    tableSort: exposedTableSort,
    serverPagination,
    isSourceEmpty: canDeriveSourceEmptyFromMain
      ? query.data === undefined
        ? undefined
        : data.meta.total === 0
      : normalizedSource
        ? normalizedSource.meta.total === 0
        : undefined
  };
}
