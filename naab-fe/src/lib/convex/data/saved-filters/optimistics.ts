import { api as convexApi } from '@/lib/convex/api';
import {
  type OptimisticCacheRollback,
  createOptimisticId,
  createOptimisticMutationSnapshot,
  isConvexQueryKeyForFunctionName,
  setQueryDataWithOptionalOptimisticRollback,
  updateMatchingConvexQueryData
} from '@/lib/convex/cache-updates';
import { queries as savedFilterQueries } from '@/lib/convex/data/saved-filters/queries';
import type {
  CreateSavedFilterRequest,
  CreateSavedFilterResponse,
  DeleteSavedFilterResponse,
  GetSavedFiltersQueryParams,
  SavedFilterListResponse,
  SavedFilterResponse,
  UpdateSavedFilterRequest,
  UpdateSavedFilterResponse
} from '@/lib/convex/data/saved-filters/types';
import { isLikelyConvexDocumentId } from '@/lib/convex/ids';
import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const SAVED_FILTER_LIST_QUERY_NAME = getFunctionName(
  convexApi.savedFilters.list
);
const OPTIMISTIC_SAVED_FILTER_ID_PREFIX = 'optimistic-saved-filter:';

export interface OptimisticSavedFilterSnapshot {
  optimisticSavedFilter: SavedFilterResponse | null;
  rollback: () => void;
}

export interface OptimisticSavedFilterDeleteSnapshot {
  removedSavedFilter: SavedFilterResponse | null;
  rollback: () => void;
}

function createOptimisticSavedFilterId(): SavedFilterResponse['id'] {
  return createOptimisticId(
    OPTIMISTIC_SAVED_FILTER_ID_PREFIX
  ) as SavedFilterResponse['id'];
}

function buildOptimisticSavedFilter(
  body: CreateSavedFilterRequest
): SavedFilterResponse {
  const nowIso = new Date().toISOString();

  return {
    id: createOptimisticSavedFilterId(),
    name: body.name.trim(),
    feature: body.feature.trim(),
    filterData: body.filterData,
    organizationId: '' as SavedFilterResponse['organizationId'],
    createdBy: '' as SavedFilterResponse['createdBy'],
    createdAt: nowIso,
    updatedAt: nowIso
  };
}

function applySavedFilterUpdate(
  savedFilter: SavedFilterResponse,
  body: UpdateSavedFilterRequest
): SavedFilterResponse {
  return {
    ...savedFilter,
    ...(body.name !== undefined ? { name: body.name.trim() } : {}),
    ...(body.filterData !== undefined ? { filterData: body.filterData } : {}),
    updatedAt: new Date().toISOString()
  };
}

function sortSavedFilters(
  filters: SavedFilterListResponse
): SavedFilterListResponse {
  return [...filters].sort(
    (left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt)
  );
}

function matchesSavedFilterListArgs(
  savedFilter: SavedFilterResponse,
  args: GetSavedFiltersQueryParams
): boolean {
  return args.feature === savedFilter.feature;
}

function upsertSavedFilterInList(
  previous: SavedFilterListResponse | undefined,
  savedFilter: SavedFilterResponse,
  args: GetSavedFiltersQueryParams
): SavedFilterListResponse | undefined {
  if (!previous) {
    return previous;
  }

  const existingIndex = previous.findIndex(
    (item) => item.id === savedFilter.id
  );
  const shouldInclude = matchesSavedFilterListArgs(savedFilter, args);
  if (!shouldInclude) {
    return existingIndex === -1
      ? previous
      : previous.filter((item) => item.id !== savedFilter.id);
  }

  const next =
    existingIndex === -1
      ? [savedFilter, ...previous]
      : previous.map((item) =>
          item.id === savedFilter.id ? savedFilter : item
        );

  return sortSavedFilters(next);
}

function replaceSavedFilterInList(
  previous: SavedFilterListResponse | undefined,
  optimisticSavedFilterId: string,
  savedFilter: SavedFilterResponse,
  args: GetSavedFiltersQueryParams
): SavedFilterListResponse | undefined {
  if (!previous) {
    return previous;
  }

  return upsertSavedFilterInList(
    previous.filter((item) => item.id !== optimisticSavedFilterId),
    savedFilter,
    args
  );
}

function removeSavedFilterFromList(
  previous: SavedFilterListResponse | undefined,
  filterId: string
): SavedFilterListResponse | undefined {
  if (!previous || !previous.some((item) => item.id === filterId)) {
    return previous;
  }

  return previous.filter((item) => item.id !== filterId);
}

function getSavedFilterDetailQueryKey(filterId: string): QueryKey | null {
  return isLikelyConvexDocumentId(filterId)
    ? savedFilterQueries.detail(filterId).queryKey
    : null;
}

function getSavedFilterFromCache(
  queryClient: QueryClient,
  filterId: string
): SavedFilterResponse | null {
  const detailQueryKey = getSavedFilterDetailQueryKey(filterId);
  if (detailQueryKey) {
    const detail =
      queryClient.getQueryData<SavedFilterResponse>(detailQueryKey);
    if (detail) {
      return detail;
    }
  }

  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(
        query.queryKey,
        SAVED_FILTER_LIST_QUERY_NAME
      )
  });

  for (const query of queries) {
    const list = queryClient.getQueryData<SavedFilterListResponse>(
      query.queryKey
    );
    const savedFilter = list?.find((item) => item.id === filterId);
    if (savedFilter) {
      return savedFilter;
    }
  }

  return null;
}

function syncSavedFilterToCache(
  queryClient: QueryClient,
  savedFilter: SavedFilterResponse,
  rollbacks?: OptimisticCacheRollback[]
): void {
  const detailQueryKey = getSavedFilterDetailQueryKey(savedFilter.id);
  if (detailQueryKey) {
    setQueryDataWithOptionalOptimisticRollback<SavedFilterResponse>(
      queryClient,
      detailQueryKey,
      () => savedFilter,
      rollbacks
    );
  }

  updateMatchingConvexQueryData<SavedFilterListResponse>(
    queryClient,
    SAVED_FILTER_LIST_QUERY_NAME,
    (previous, args) =>
      args
        ? upsertSavedFilterInList(
            previous,
            savedFilter,
            args as GetSavedFiltersQueryParams
          )
        : previous,
    rollbacks
  );
}

function replaceOptimisticSavedFilterInCache(
  queryClient: QueryClient,
  optimisticSavedFilterId: string,
  savedFilter: SavedFilterResponse
): void {
  updateMatchingConvexQueryData<SavedFilterListResponse>(
    queryClient,
    SAVED_FILTER_LIST_QUERY_NAME,
    (previous, args) =>
      args
        ? replaceSavedFilterInList(
            previous,
            optimisticSavedFilterId,
            savedFilter,
            args as GetSavedFiltersQueryParams
          )
        : previous
  );

  syncSavedFilterToCache(queryClient, savedFilter);
}

function removeSavedFilterFromCache(
  queryClient: QueryClient,
  filterId: string,
  rollbacks?: OptimisticCacheRollback[]
): void {
  const detailQueryKey = getSavedFilterDetailQueryKey(filterId);
  if (detailQueryKey) {
    setQueryDataWithOptionalOptimisticRollback<SavedFilterResponse | undefined>(
      queryClient,
      detailQueryKey,
      () => undefined,
      rollbacks
    );
  }

  updateMatchingConvexQueryData<SavedFilterListResponse>(
    queryClient,
    SAVED_FILTER_LIST_QUERY_NAME,
    (previous) => removeSavedFilterFromList(previous, filterId),
    rollbacks
  );
}

function createNoopSnapshot(): OptimisticSavedFilterSnapshot {
  return {
    optimisticSavedFilter: null,
    rollback: () => undefined
  };
}

function createNoopDeleteSnapshot(): OptimisticSavedFilterDeleteSnapshot {
  return {
    removedSavedFilter: null,
    rollback: () => undefined
  };
}

export function applyOptimisticSavedFilterCreate(
  queryClient: QueryClient,
  body: CreateSavedFilterRequest
): OptimisticSavedFilterSnapshot {
  const optimisticSavedFilter = buildOptimisticSavedFilter(body);
  const rollbacks: OptimisticCacheRollback[] = [];

  syncSavedFilterToCache(queryClient, optimisticSavedFilter, rollbacks);

  return createOptimisticMutationSnapshot(queryClient, rollbacks, {
    optimisticSavedFilter
  });
}

export function replaceOptimisticSavedFilterCreate(
  queryClient: QueryClient,
  snapshot: OptimisticSavedFilterSnapshot,
  data: CreateSavedFilterResponse
): void {
  if (!snapshot.optimisticSavedFilter) {
    syncSavedFilterToCache(queryClient, data);

    return;
  }

  snapshot.rollback();
  replaceOptimisticSavedFilterInCache(
    queryClient,
    snapshot.optimisticSavedFilter.id,
    data
  );
}

export function applyOptimisticSavedFilterUpdate(
  queryClient: QueryClient,
  filterId: string,
  body: UpdateSavedFilterRequest
): OptimisticSavedFilterSnapshot {
  const cachedSavedFilter = getSavedFilterFromCache(queryClient, filterId);
  if (!cachedSavedFilter) {
    return createNoopSnapshot();
  }

  const optimisticSavedFilter = applySavedFilterUpdate(cachedSavedFilter, body);
  const rollbacks: OptimisticCacheRollback[] = [];

  syncSavedFilterToCache(queryClient, optimisticSavedFilter, rollbacks);

  return createOptimisticMutationSnapshot(queryClient, rollbacks, {
    optimisticSavedFilter
  });
}

export function replaceOptimisticSavedFilterUpdate(
  queryClient: QueryClient,
  _snapshot: OptimisticSavedFilterSnapshot,
  data: UpdateSavedFilterResponse
): void {
  syncSavedFilterToCache(queryClient, data);
}

export function applyOptimisticSavedFilterDelete(
  queryClient: QueryClient,
  filterId: string
): OptimisticSavedFilterDeleteSnapshot {
  const removedSavedFilter = getSavedFilterFromCache(queryClient, filterId);
  if (!removedSavedFilter) {
    return createNoopDeleteSnapshot();
  }

  const rollbacks: OptimisticCacheRollback[] = [];
  removeSavedFilterFromCache(queryClient, filterId, rollbacks);

  return createOptimisticMutationSnapshot(queryClient, rollbacks, {
    removedSavedFilter
  });
}

export function replaceOptimisticSavedFilterDelete(
  queryClient: QueryClient,
  _snapshot: OptimisticSavedFilterDeleteSnapshot,
  data: DeleteSavedFilterResponse
): void {
  removeSavedFilterFromCache(queryClient, data.filterId);
}
