import { api as convexApi } from '@/lib/convex/api';
import { isConvexQueryKeyForFunctionName } from '@/lib/convex/cache-updates';
import { queries as allergyQueries } from '@/lib/convex/data/allergies/queries';
import type {
  AllergyListItem,
  AllergyListResponse,
  AllergyResponse,
  GetAllergiesQueryParams,
  UpdateAllergyRequest,
  UpdateAllergyResponse
} from '@/lib/convex/data/allergies/types';
import { isLikelyConvexDocumentId } from '@/lib/convex/ids';
import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const ALLERGY_LIST_QUERY_NAME = getFunctionName(convexApi.allergies.list);

interface AllergyCacheRollback {
  queryKey: QueryKey;
  previous: unknown;
  optimistic: unknown;
}

export interface OptimisticAllergyUpdateSnapshot {
  optimisticAllergy: AllergyResponse | null;
  rollback: () => void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getQueryKeyArgs(queryKey: QueryKey): Record<string, unknown> | null {
  const args = queryKey[2];

  return isRecord(args) ? args : null;
}

function createRollback(
  queryClient: QueryClient,
  rollbacks: AllergyCacheRollback[]
): () => void {
  return () => {
    for (const rollback of rollbacks.reverse()) {
      if (queryClient.getQueryData(rollback.queryKey) !== rollback.optimistic) {
        continue;
      }

      queryClient.setQueryData(rollback.queryKey, rollback.previous);
    }
  };
}

function setQueryDataWithRollback<TData>(
  queryClient: QueryClient,
  rollbacks: AllergyCacheRollback[],
  queryKey: QueryKey,
  updater: (previous: TData | undefined) => TData | undefined
): void {
  const previous = queryClient.getQueryData<TData>(queryKey);
  const optimistic = updater(previous);
  if (optimistic === previous) {
    return;
  }

  rollbacks.push({ queryKey, previous, optimistic });
  queryClient.setQueryData(queryKey, optimistic);
}

function normalizeOptionalText(
  value: string | null | undefined
): string | null {
  if (value === undefined || value === null) {
    return null;
  }

  const trimmed = value.trim();

  return trimmed.length > 0 ? trimmed : null;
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

function getAllergyDetailQueryKey(allergyId: string) {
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
    const list = queryClient.getQueryData<AllergyListResponse>(query.queryKey);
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

function compareStrings(
  left: string | null | undefined,
  right: string | null | undefined,
  order: 'asc' | 'desc'
): number {
  const result = (left ?? '').localeCompare(right ?? '', undefined, {
    sensitivity: 'base'
  });

  return order === 'asc' ? result : -result;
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
        return compareStrings(left.name, right.name, sortOrder);
      case 'description':
        return compareStrings(left.description, right.description, sortOrder);
      case 'dangerLevel':
        return compareDangerLevels(
          left.dangerLevel,
          right.dangerLevel,
          sortOrder
        );
      case 'createdAt':
      default:
        return compareStrings(left.createdAt, right.createdAt, sortOrder);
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

function getRecordId(value: Record<string, unknown>): string | null {
  if (typeof value.id === 'string') {
    return value.id;
  }

  if (typeof value._id === 'string') {
    return value._id;
  }

  return null;
}

function setRecordValue(
  original: Record<string, unknown>,
  current: Record<string, unknown>,
  key: string,
  value: unknown
): Record<string, unknown> {
  if (current[key] === value) {
    return current;
  }

  const next = current === original ? { ...current } : current;
  next[key] = value;

  return next;
}

function patchAllergyFields(
  record: Record<string, unknown>,
  allergy: AllergyResponse
): Record<string, unknown> {
  let next = record;

  if (typeof next.name === 'string') {
    next = setRecordValue(record, next, 'name', allergy.name);
  }
  if (Object.prototype.hasOwnProperty.call(next, 'description')) {
    next = setRecordValue(record, next, 'description', allergy.description);
  }
  if (Object.prototype.hasOwnProperty.call(next, 'dangerLevel')) {
    next = setRecordValue(record, next, 'dangerLevel', allergy.dangerLevel);
  }

  return next;
}

function syncAllergyInRecord(
  value: Record<string, unknown>,
  allergy: AllergyResponse
): Record<string, unknown> {
  let next = value;

  for (const [key, child] of Object.entries(value)) {
    const syncedChild = syncAllergyInCachedValue(child, allergy);
    if (syncedChild !== child) {
      next = setRecordValue(value, next, key, syncedChild);
    }
  }

  if (getRecordId(next) === allergy.id) {
    next = patchAllergyFields(next, allergy);
  }

  if (next.allergyId === allergy.id) {
    next = patchAllergyFields(next, allergy);
  }

  if (Array.isArray(next.allergies)) {
    const hasDangerAllergy = next.allergies.some(
      (item) => isRecord(item) && item.dangerLevel === 'danger'
    );
    if (
      Object.prototype.hasOwnProperty.call(next, 'hasDangerAllergy') &&
      next.hasDangerAllergy !== hasDangerAllergy
    ) {
      next = setRecordValue(value, next, 'hasDangerAllergy', hasDangerAllergy);
    }
  }

  return next;
}

function syncAllergyInCachedValue(
  value: unknown,
  allergy: AllergyResponse
): unknown {
  if (Array.isArray(value)) {
    let didChange = false;
    const data = value.map((entry) => {
      const syncedEntry = syncAllergyInCachedValue(entry, allergy);
      if (syncedEntry !== entry) {
        didChange = true;
      }

      return syncedEntry;
    });

    return didChange ? data : value;
  }

  if (!isRecord(value)) {
    return value;
  }

  const syncedRecord = syncAllergyInRecord(value, allergy);

  return syncedRecord === value ? value : syncedRecord;
}

function syncAllergyAcrossConvexQueries(
  queryClient: QueryClient,
  allergy: AllergyResponse,
  rollbacks?: AllergyCacheRollback[]
): void {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      query.queryKey[0] === 'convexQuery' &&
      !isConvexQueryKeyForFunctionName(query.queryKey, ALLERGY_LIST_QUERY_NAME)
  });

  for (const query of queries) {
    const updater = (previous: unknown) =>
      syncAllergyInCachedValue(previous, allergy);

    if (rollbacks) {
      setQueryDataWithRollback(queryClient, rollbacks, query.queryKey, updater);
    } else {
      queryClient.setQueryData(query.queryKey, updater);
    }
  }
}

function syncAllergyLists(
  queryClient: QueryClient,
  allergy: AllergyResponse,
  rollbacks?: AllergyCacheRollback[]
): void {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, ALLERGY_LIST_QUERY_NAME)
  });

  for (const query of queries) {
    const args = getQueryKeyArgs(query.queryKey);
    if (!args) {
      continue;
    }

    const updater = (previous: AllergyListResponse | undefined) =>
      upsertAllergyInList(previous, allergy, args as GetAllergiesQueryParams);

    if (rollbacks) {
      setQueryDataWithRollback(queryClient, rollbacks, query.queryKey, updater);
    } else {
      queryClient.setQueryData(query.queryKey, updater);
    }
  }
}

function createNoopSnapshot(): OptimisticAllergyUpdateSnapshot {
  return {
    optimisticAllergy: null,
    rollback: () => undefined
  };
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
  syncAllergyAcrossConvexQueries(queryClient, allergy);
}

export function shouldOptimisticallyUpdateAllergy(
  queryClient: QueryClient,
  allergyId: string,
  body: UpdateAllergyRequest
): boolean {
  const cachedAllergy = getCachedAllergy(queryClient, allergyId);
  if (!cachedAllergy) {
    return false;
  }
  if (body.name === undefined) {
    return true;
  }

  return body.name.trim() === cachedAllergy.name.trim();
}

export function applyOptimisticAllergyUpdate(
  queryClient: QueryClient,
  allergyId: string,
  body: UpdateAllergyRequest
): OptimisticAllergyUpdateSnapshot {
  const cachedAllergy = getCachedAllergy(queryClient, allergyId);
  if (
    !cachedAllergy ||
    !shouldOptimisticallyUpdateAllergy(queryClient, allergyId, body)
  ) {
    return createNoopSnapshot();
  }

  const optimisticAllergy = applyAllergyUpdate(cachedAllergy, body);
  const rollbacks: AllergyCacheRollback[] = [];
  const detailQueryKey = getAllergyDetailQueryKey(allergyId);
  if (detailQueryKey) {
    setQueryDataWithRollback<AllergyResponse>(
      queryClient,
      rollbacks,
      detailQueryKey,
      () => optimisticAllergy
    );
  }

  syncAllergyLists(queryClient, optimisticAllergy, rollbacks);
  syncAllergyAcrossConvexQueries(queryClient, optimisticAllergy, rollbacks);

  return {
    optimisticAllergy,
    rollback:
      rollbacks.length > 0
        ? createRollback(queryClient, rollbacks)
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
