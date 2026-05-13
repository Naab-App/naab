import { api as convexApi } from '@/lib/convex/api';
import {
  type OptimisticCacheRollback,
  compareOptionalStrings,
  createOptimisticCacheRollback,
  isConvexQueryKeyForFunctionName,
  normalizeOptionalText,
  setQueryDataWithOptimisticRollback,
  setQueryDataWithOptionalOptimisticRollback,
  updateMatchingConvexQueryData
} from '@/lib/convex/cache-updates';
import { queries as allergyQueries } from '@/lib/convex/data/allergies/queries';
import type {
  AllergyListItem,
  AllergyListResponse,
  AllergyResponse,
  GetAllergiesQueryParams,
  UpdateAllergyRequest,
  UpdateAllergyResponse
} from '@/lib/convex/data/allergies/types';
import { removeAllergyFromPatientsCache } from '@/lib/convex/data/patients/optimistics';
import { isLikelyConvexDocumentId } from '@/lib/convex/ids';
import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const ALLERGY_LIST_QUERY_NAME = getFunctionName(convexApi.allergies.list);

export interface OptimisticAllergyUpdateSnapshot {
  optimisticAllergy: AllergyResponse | null;
  rollback: () => void;
}

export interface OptimisticAllergyDeleteSnapshot {
  rollback: () => void;
}

function applyAllergyUpdate(
  allergy: AllergyResponse,
  body: UpdateAllergyRequest
): AllergyResponse {
  return {
    ...allergy,
    name: body.name === undefined ? allergy.name : body.name.trim(),
    description:
      body.description === undefined
        ? allergy.description
        : normalizeOptionalText(body.description),
    dangerLevel:
      body.dangerLevel === undefined ? allergy.dangerLevel : body.dangerLevel,
    updatedAt: new Date().toISOString()
  };
}

function getAllergyDetailQueryKey(allergyId: string): QueryKey | null {
  return isLikelyConvexDocumentId(allergyId)
    ? allergyQueries.detail(allergyId).queryKey
    : null;
}

function getCachedAllergy(
  queryClient: QueryClient,
  allergyId: string
): AllergyResponse | null {
  const detailQueryKey = getAllergyDetailQueryKey(allergyId);
  if (detailQueryKey) {
    const detail = queryClient.getQueryData<AllergyResponse>(detailQueryKey);
    if (detail) {
      return detail;
    }
  }

  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, ALLERGY_LIST_QUERY_NAME)
  });

  for (const query of queries) {
    const list = query.state.data as AllergyListResponse | undefined;
    const allergy = list?.data.find((item) => item.id === allergyId);
    if (allergy) {
      return allergy;
    }
  }

  return null;
}

function matchesAllergySearch(
  allergy: AllergyListItem,
  search: string | undefined
): boolean {
  const needle = search?.trim().toLowerCase();
  if (!needle) {
    return true;
  }

  return [allergy.name, allergy.description ?? '']
    .join(' ')
    .toLowerCase()
    .includes(needle);
}

function matchesAllergyListArgs(
  allergy: AllergyListItem,
  args: GetAllergiesQueryParams,
  isExistingListItem: boolean
): boolean {
  if (args.dangerLevel && args.dangerLevel !== allergy.dangerLevel) {
    return false;
  }
  if (!matchesAllergySearch(allergy, args.search)) {
    return false;
  }
  if (args.filter && !isExistingListItem) {
    return false;
  }

  return true;
}

function compareDangerLevels(
  left: AllergyListItem['dangerLevel'],
  right: AllergyListItem['dangerLevel'],
  order: 'asc' | 'desc'
): number {
  const weight: Record<AllergyListItem['dangerLevel'], number> = {
    danger: 0,
    normal: 1
  };
  const result = weight[left] - weight[right];

  return order === 'asc' ? result : -result;
}

function sortAllergyListData(
  data: AllergyListItem[],
  args: GetAllergiesQueryParams
): AllergyListItem[] {
  const sortBy = args.sortBy ?? 'createdAt';
  const sortOrder =
    args.sortOrder ?? (args.sortBy === undefined ? 'desc' : 'asc');

  return [...data].sort((left, right) => {
    switch (sortBy) {
      case 'name':
        return compareOptionalStrings(left.name, right.name, sortOrder);
      case 'description':
        return compareOptionalStrings(
          left.description,
          right.description,
          sortOrder
        );
      case 'dangerLevel':
        return compareDangerLevels(
          left.dangerLevel,
          right.dangerLevel,
          sortOrder
        );
      case 'createdAt':
      default:
        return compareOptionalStrings(
          left.createdAt,
          right.createdAt,
          sortOrder
        );
    }
  });
}

function upsertAllergyInList(
  previous: AllergyListResponse | undefined,
  allergy: AllergyResponse,
  args: GetAllergiesQueryParams
): AllergyListResponse | undefined {
  if (!previous) {
    return previous;
  }

  const existingIndex = previous.data.findIndex(
    (item) => item.id === allergy.id
  );
  const shouldInclude = matchesAllergyListArgs(
    allergy,
    args,
    existingIndex !== -1
  );

  if (!shouldInclude) {
    return existingIndex === -1
      ? previous
      : {
          ...previous,
          data: previous.data.filter((item) => item.id !== allergy.id)
        };
  }

  const data =
    existingIndex === -1
      ? [allergy, ...previous.data]
      : previous.data.map((item) => (item.id === allergy.id ? allergy : item));

  return {
    ...previous,
    data: sortAllergyListData(data, args)
  };
}

function removeAllergyFromList(
  previous: AllergyListResponse | undefined,
  allergyId: string
): AllergyListResponse | undefined {
  if (!previous) {
    return previous;
  }

  const data = previous.data.filter((allergy) => allergy.id !== allergyId);
  if (data.length === previous.data.length) {
    return previous;
  }

  return {
    ...previous,
    data
  };
}

function syncAllergyLists(
  queryClient: QueryClient,
  allergy: AllergyResponse,
  rollbacks?: OptimisticCacheRollback[]
): void {
  updateMatchingConvexQueryData<AllergyListResponse>(
    queryClient,
    ALLERGY_LIST_QUERY_NAME,
    (previous, args) =>
      args
        ? upsertAllergyInList(
            previous,
            allergy,
            args as GetAllergiesQueryParams
          )
        : previous,
    rollbacks
  );
}

function removeAllergyLists(
  queryClient: QueryClient,
  allergyId: string,
  rollbacks?: OptimisticCacheRollback[]
): void {
  updateMatchingConvexQueryData<AllergyListResponse>(
    queryClient,
    ALLERGY_LIST_QUERY_NAME,
    (previous) => removeAllergyFromList(previous, allergyId),
    rollbacks
  );
}

function createNoopSnapshot(): OptimisticAllergyUpdateSnapshot {
  return {
    optimisticAllergy: null,
    rollback: () => undefined
  };
}

function canApplyOptimisticAllergyUpdate(
  cachedAllergy: AllergyResponse,
  body: UpdateAllergyRequest
): boolean {
  return (
    body.name === undefined || body.name.trim() === cachedAllergy.name.trim()
  );
}

export function syncAllergyToCache(
  queryClient: QueryClient,
  allergy: AllergyResponse
): void {
  const detailQueryKey = getAllergyDetailQueryKey(allergy.id);
  if (detailQueryKey) {
    queryClient.setQueryData(detailQueryKey, allergy);
  }

  syncAllergyLists(queryClient, allergy);
}

export function removeAllergyFromCache(
  queryClient: QueryClient,
  allergyId: string,
  rollbacks?: OptimisticCacheRollback[]
): void {
  const detailQueryKey = getAllergyDetailQueryKey(allergyId);
  if (detailQueryKey) {
    setQueryDataWithOptionalOptimisticRollback<AllergyResponse | undefined>(
      queryClient,
      detailQueryKey,
      () => undefined,
      rollbacks
    );
  }

  removeAllergyLists(queryClient, allergyId, rollbacks);
  removeAllergyFromPatientsCache(queryClient, allergyId, rollbacks);
}

export function shouldOptimisticallyUpdateAllergy(
  queryClient: QueryClient,
  allergyId: string,
  body: UpdateAllergyRequest
): boolean {
  const cachedAllergy = getCachedAllergy(queryClient, allergyId);

  return cachedAllergy
    ? canApplyOptimisticAllergyUpdate(cachedAllergy, body)
    : false;
}

export function applyOptimisticAllergyUpdate(
  queryClient: QueryClient,
  allergyId: string,
  body: UpdateAllergyRequest
): OptimisticAllergyUpdateSnapshot {
  const cachedAllergy = getCachedAllergy(queryClient, allergyId);
  if (!cachedAllergy || !canApplyOptimisticAllergyUpdate(cachedAllergy, body)) {
    return createNoopSnapshot();
  }

  const optimisticAllergy = applyAllergyUpdate(cachedAllergy, body);
  const rollbacks: OptimisticCacheRollback[] = [];
  const detailQueryKey = getAllergyDetailQueryKey(allergyId);
  if (detailQueryKey) {
    setQueryDataWithOptimisticRollback<AllergyResponse>(
      queryClient,
      rollbacks,
      detailQueryKey,
      () => optimisticAllergy
    );
  }

  syncAllergyLists(queryClient, optimisticAllergy, rollbacks);

  return {
    optimisticAllergy,
    rollback:
      rollbacks.length > 0
        ? createOptimisticCacheRollback(queryClient, rollbacks)
        : () => undefined
  };
}

export function applyOptimisticAllergyDelete(
  queryClient: QueryClient,
  allergyId: string
): OptimisticAllergyDeleteSnapshot {
  const rollbacks: OptimisticCacheRollback[] = [];
  removeAllergyFromCache(queryClient, allergyId, rollbacks);

  return {
    rollback:
      rollbacks.length > 0
        ? createOptimisticCacheRollback(queryClient, rollbacks)
        : () => undefined
  };
}

export function replaceOptimisticAllergyUpdate(
  queryClient: QueryClient,
  _snapshot: OptimisticAllergyUpdateSnapshot,
  data: UpdateAllergyResponse
): void {
  syncAllergyToCache(queryClient, data);
}

export function replaceOptimisticAllergyDelete(
  queryClient: QueryClient,
  allergyId: string
): void {
  removeAllergyFromCache(queryClient, allergyId);
}
