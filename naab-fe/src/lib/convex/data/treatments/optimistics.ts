import { api as convexApi } from '@/lib/convex/api';
import {
  type OptimisticCacheRollback,
  createOptimisticCacheRollback,
  getConvexQueryArgs,
  invalidateConvexQueriesForFunctionNames,
  isConvexQueryKeyForFunctionNames,
  isRecord,
  normalizeOptionalText,
  setQueryDataWithOptimisticRollback,
  updateMetaTotal
} from '@/lib/convex/cache-updates';
import type {
  TreatmentFullListResponse,
  TreatmentListResponse,
  TreatmentResponse,
  TreatmentSummaryListResponse,
  UpdateTreatmentRequest,
  UpdateTreatmentResponse
} from '@/lib/convex/data/treatments/types';
import type { QueryClient } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const DEFAULT_TREATMENT_COLOR = '#888888';

const TREATMENT_CONVEX_QUERY_NAMES = new Set([
  getFunctionName(convexApi.treatments.listPage),
  getFunctionName(convexApi.treatments.list),
  getFunctionName(convexApi.treatments.summary),
  getFunctionName(convexApi.treatments.get)
]);

type TreatmentCacheItem = Record<string, unknown> & {
  id: string;
  name: string;
  code?: string | null;
  description?: string | null;
  color?: string | null;
  price?: string | number;
  sortOrder?: number;
  isActive?: boolean;
  updatedAt?: string;
};

type TreatmentCacheData =
  | TreatmentResponse
  | TreatmentListResponse
  | TreatmentFullListResponse
  | TreatmentSummaryListResponse;

interface OptimisticTreatmentUpdate {
  applied: boolean;
  rollback: () => void;
}

function isTreatmentCacheItem(value: unknown): value is TreatmentCacheItem {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string'
  );
}

function hasDataArray(value: unknown): value is {
  data: unknown[];
  meta?: unknown;
} {
  return isRecord(value) && Array.isArray(value.data);
}

function getTreatmentId(value: unknown): string | null {
  return isTreatmentCacheItem(value) ? value.id : null;
}

function findTreatmentInCachedValue(
  value: unknown,
  treatmentId: string
): TreatmentCacheItem | null {
  if (isTreatmentCacheItem(value) && value.id === treatmentId) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.find((item) => getTreatmentId(item) === treatmentId) ?? null;
  }

  if (isRecord(value) && Array.isArray(value.data)) {
    return (
      value.data.find((item) => getTreatmentId(item) === treatmentId) ?? null
    );
  }

  return null;
}

function findCachedTreatment(
  queryClient: QueryClient,
  treatmentId: string
): TreatmentCacheItem | null {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionNames(
        query.queryKey,
        TREATMENT_CONVEX_QUERY_NAMES
      )
  });
  let treatmentSnapshot: TreatmentCacheItem | null = null;

  for (const query of queries) {
    const treatment = findTreatmentInCachedValue(
      queryClient.getQueryData(query.queryKey),
      treatmentId
    );
    if (treatment) {
      treatmentSnapshot = treatmentSnapshot
        ? mergeDefinedTreatmentFields(treatmentSnapshot, treatment)
        : treatment;
    }
  }

  return treatmentSnapshot;
}

function normalizeTreatmentColor(value: string | null | undefined): string {
  return (
    normalizeOptionalText(value) ?? DEFAULT_TREATMENT_COLOR
  ).toUpperCase();
}

function buildOptimisticTreatment(
  current: TreatmentCacheItem,
  body: UpdateTreatmentRequest
): TreatmentCacheItem {
  return {
    ...current,
    name: body.name !== undefined ? body.name.trim() : current.name,
    code:
      body.code !== undefined ? normalizeOptionalText(body.code) : current.code,
    description:
      body.description !== undefined
        ? normalizeOptionalText(body.description)
        : current.description,
    price: body.price !== undefined ? String(body.price) : current.price,
    color:
      body.color !== undefined
        ? normalizeTreatmentColor(body.color)
        : current.color,
    sortOrder:
      body.sortOrder !== undefined ? body.sortOrder : current.sortOrder,
    isActive: body.isActive !== undefined ? body.isActive : current.isActive,
    updatedAt: new Date().toISOString()
  };
}

function canOptimisticallyUpdateName(
  current: TreatmentCacheItem,
  body: UpdateTreatmentRequest
): boolean {
  return body.name === undefined || body.name.trim() === current.name;
}

function matchesSearch(
  treatment: TreatmentCacheItem,
  search: unknown
): boolean {
  if (typeof search !== 'string' || search.trim().length === 0) {
    return true;
  }

  const query = search.trim().toLowerCase();

  return (
    treatment.name.toLowerCase().includes(query) ||
    (treatment.code ?? '').toLowerCase().includes(query) ||
    (treatment.description ?? '').toLowerCase().includes(query)
  );
}

function matchesSimpleArgs(
  treatment: TreatmentCacheItem,
  args: Record<string, unknown> | null
): boolean {
  if (
    typeof args?.isActive === 'boolean' &&
    treatment.isActive !== args.isActive
  ) {
    return false;
  }

  return matchesSearch(treatment, args?.search);
}

function mergeDefinedTreatmentFields<TItem extends object>(
  item: TItem,
  treatment: TreatmentCacheItem
): TItem {
  const nextItem = { ...item } as Record<string, unknown>;

  for (const [key, value] of Object.entries(treatment)) {
    if (value !== undefined) {
      nextItem[key] = value;
    }
  }

  return nextItem as TItem;
}

function mergeTreatmentItem<TItem>(
  item: TItem,
  treatment: TreatmentCacheItem
): TItem {
  return isRecord(item) ? mergeDefinedTreatmentFields(item, treatment) : item;
}

function updateTreatmentArray<TItem>(
  data: TItem[],
  treatment: TreatmentCacheItem,
  args: Record<string, unknown> | null
): TItem[] {
  let didChange = false;
  const nextData: TItem[] = [];

  for (const item of data) {
    if (getTreatmentId(item) !== treatment.id) {
      nextData.push(item);
      continue;
    }

    didChange = true;
    if (matchesSimpleArgs(treatment, args)) {
      nextData.push(mergeTreatmentItem(item, treatment));
    }
  }

  return didChange ? nextData : data;
}

function updateTreatmentCacheData<TData>(
  previous: TData | undefined,
  treatment: TreatmentCacheItem,
  args: Record<string, unknown> | null
): TData | undefined {
  if (!previous) {
    return previous;
  }

  if (isTreatmentCacheItem(previous) && previous.id === treatment.id) {
    return mergeTreatmentItem(previous, treatment);
  }

  if (Array.isArray(previous)) {
    return updateTreatmentArray(previous, treatment, args) as TData;
  }

  if (!hasDataArray(previous)) {
    return previous;
  }

  const nextData = updateTreatmentArray(previous.data, treatment, args);
  if (nextData === previous.data) {
    return previous;
  }

  return {
    ...previous,
    data: nextData,
    meta:
      nextData.length === previous.data.length
        ? previous.meta
        : updateMetaTotal(previous.meta, nextData.length - previous.data.length)
  } as TData;
}

export function invalidateTreatmentConvexQueries(
  queryClient: QueryClient
): Promise<void> {
  return invalidateConvexQueriesForFunctionNames(
    queryClient,
    TREATMENT_CONVEX_QUERY_NAMES
  );
}

export function syncTreatmentToCache(
  queryClient: QueryClient,
  treatment: UpdateTreatmentResponse
): void {
  const treatmentItem = treatment as TreatmentCacheItem;
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionNames(
        query.queryKey,
        TREATMENT_CONVEX_QUERY_NAMES
      )
  });

  for (const query of queries) {
    queryClient.setQueryData<TreatmentCacheData>(query.queryKey, (previous) =>
      updateTreatmentCacheData(
        previous,
        treatmentItem,
        getConvexQueryArgs(query.queryKey)
      )
    );
  }
}

export function applyOptimisticTreatmentUpdate(
  queryClient: QueryClient,
  treatmentId: string,
  body: UpdateTreatmentRequest
): OptimisticTreatmentUpdate {
  const current = findCachedTreatment(queryClient, treatmentId);
  if (!current || !canOptimisticallyUpdateName(current, body)) {
    return {
      applied: false,
      rollback: () => undefined
    };
  }

  const optimisticTreatment = buildOptimisticTreatment(current, body);
  const rollbacks: OptimisticCacheRollback[] = [];
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionNames(
        query.queryKey,
        TREATMENT_CONVEX_QUERY_NAMES
      )
  });

  for (const query of queries) {
    setQueryDataWithOptimisticRollback<TreatmentCacheData>(
      queryClient,
      rollbacks,
      query.queryKey,
      (previous) =>
        updateTreatmentCacheData(
          previous,
          optimisticTreatment,
          getConvexQueryArgs(query.queryKey)
        )
    );
  }

  return {
    applied: rollbacks.length > 0,
    rollback: createOptimisticCacheRollback(queryClient, rollbacks)
  };
}

export function replaceOptimisticTreatmentUpdate(
  queryClient: QueryClient,
  _optimisticUpdate: OptimisticTreatmentUpdate,
  treatment: UpdateTreatmentResponse
): void {
  syncTreatmentToCache(queryClient, treatment);
}
