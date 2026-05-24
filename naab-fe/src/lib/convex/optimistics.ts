import { api as convexApi } from '@/lib/convex/api';
import { queries as authQueries } from '@/lib/convex/data/auth/queries';
import type { CurrentUser } from '@/lib/convex/data/auth/types';
import { queries as clinicQueries } from '@/lib/convex/data/clinics/queries';
import type {
  ActiveClinicResponse,
  ClinicDetailResponse,
  ClinicListResponse,
  UpdateClinicResponse
} from '@/lib/convex/data/clinics/types';
import type { QueryClient, QueryKey } from '@tanstack/react-query';
import type { FunctionReturnType } from 'convex/server';
import { getFunctionName } from 'convex/server';
import { getTrimmedName } from '@/utils/common/trimmed-string';

const CONVEX_QUERY = 'convexQuery' as const;
type EntityRecord = Record<string, unknown> & {
  id?: string;
  _id?: string;
};

interface EntityListResponse<TItem extends object> {
  data: TItem[];
  meta?: unknown;
}

interface EntityCacheOptions<TItem extends object> {
  getId?: (item: TItem) => string | null | undefined;
}

interface RecentMutationCacheReplay {
  result: unknown;
  expiresAt: number;
}

interface SyncMutationCacheOptions {
  skipIfTargetNewer?: boolean;
}

const RECENT_MUTATION_CACHE_REPLAY_WINDOW_MS = 5_000;
const MAX_RECENT_MUTATION_CACHE_REPLAYS = 25;
let recentMutationCacheReplays: RecentMutationCacheReplay[] = [];

export interface OptimisticCacheRollback {
  queryKey: QueryKey;
  previous: unknown;
  optimistic: unknown;
}

export interface OptimisticMutationSnapshot {
  rollback: () => void;
}

export async function runWithOptimisticSnapshot<T>(
  snapshot: OptimisticMutationSnapshot,
  action: () => Promise<T>
): Promise<T> {
  try {
    return await action();
  } catch (error) {
    snapshot.rollback();
    throw error;
  }
}

export interface QueryCacheSnapshot {
  queryKey: QueryKey;
  data: unknown;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function getRecordId(value: unknown): string | null {
  if (!isRecord(value)) {
    return null;
  }

  if (typeof value.id === 'string') {
    return value.id;
  }

  if (typeof value._id === 'string') {
    return value._id;
  }

  return null;
}

let optimisticIdSequence = 0;

export function createOptimisticId(prefix: string): string {
  optimisticIdSequence += 1;

  return `${prefix}${Date.now()}:${optimisticIdSequence}`;
}

export function isOptimisticId(
  id: string | null | undefined,
  prefix: string
): boolean {
  return !!id && id.startsWith(prefix);
}

export function normalizeOptionalText(
  value: string | null | undefined
): string | null {
  return getTrimmedName(value);
}

export function textIncludes(
  value: string | null | undefined,
  search: string
): boolean {
  return (value ?? '').toLowerCase().includes(search);
}

export function compareOptionalStrings(
  left: string | null | undefined,
  right: string | null | undefined,
  order: 'asc' | 'desc'
): number {
  const result = (left ?? '').localeCompare(right ?? '', undefined, {
    sensitivity: 'base'
  });

  return order === 'asc' ? result : -result;
}

export function compareNumbersByOrder(
  left: number,
  right: number,
  order: 'asc' | 'desc'
): number {
  const result = left - right;

  return order === 'asc' ? result : -result;
}

function getPositiveNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? value
    : null;
}

export function isFirstPageArgs(args: { page?: unknown }): boolean {
  return (typeof args.page === 'number' ? args.page : 1) <= 1;
}

export function getListLimit(
  args: { limit?: unknown },
  meta: { limit?: unknown } | undefined,
  fallback: number
): number {
  return (
    getPositiveNumber(args.limit) ?? getPositiveNumber(meta?.limit) ?? fallback
  );
}

export function updateMetaTotal<TMeta>(meta: TMeta, delta: number): TMeta {
  if (!isRecord(meta) || typeof meta.total !== 'number') {
    return meta;
  }

  return {
    ...meta,
    total: Math.max(0, meta.total + delta)
  };
}

export function updatePaginatedMetaTotal<
  TMeta extends {
    total: number;
    page?: number;
    limit?: number;
    totalPages?: number;
    hasNextPage?: boolean;
    hasPrevPage?: boolean;
  }
>(meta: TMeta, delta: number): TMeta {
  const total = Math.max(0, meta.total + delta);
  const page = getPositiveNumber(meta.page) ?? 1;
  const limit = getPositiveNumber(meta.limit) ?? Math.max(total, 1);
  const totalPages = Math.max(Math.ceil(total / limit), 1);

  return {
    ...meta,
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1
  };
}

export function getConvexQueryArgs(
  queryKey: readonly unknown[]
): Record<string, unknown> | null {
  const args = queryKey[2];

  return isRecord(args) ? args : null;
}

export function createOptimisticCacheRollback(
  queryClient: QueryClient,
  rollbacks: OptimisticCacheRollback[]
): () => void {
  return () => {
    for (let index = rollbacks.length - 1; index >= 0; index -= 1) {
      const rollback = rollbacks[index];
      if (queryClient.getQueryData(rollback.queryKey) !== rollback.optimistic) {
        continue;
      }

      queryClient.setQueryData(rollback.queryKey, rollback.previous);
    }
  };
}

export function createOptionalOptimisticCacheRollback(
  queryClient: QueryClient,
  rollbacks: OptimisticCacheRollback[]
): () => void {
  return rollbacks.length > 0
    ? createOptimisticCacheRollback(queryClient, rollbacks)
    : () => undefined;
}

export function createOptimisticMutationSnapshot<TSnapshot extends object>(
  queryClient: QueryClient,
  rollbacks: OptimisticCacheRollback[],
  snapshot: TSnapshot
): TSnapshot & OptimisticMutationSnapshot {
  return {
    ...snapshot,
    rollback: createOptionalOptimisticCacheRollback(queryClient, rollbacks)
  };
}

export function setQueryDataWithOptimisticRollback<TData>(
  queryClient: QueryClient,
  rollbacks: OptimisticCacheRollback[],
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

export function setQueryDataWithOptionalOptimisticRollback<TData>(
  queryClient: QueryClient,
  queryKey: QueryKey,
  updater: (previous: TData | undefined) => TData | undefined,
  rollbacks?: OptimisticCacheRollback[]
): void {
  if (rollbacks) {
    setQueryDataWithOptimisticRollback(
      queryClient,
      rollbacks,
      queryKey,
      updater
    );

    return;
  }

  queryClient.setQueryData(queryKey, updater);
}

export function setQueryDataWithSnapshot<TData>(
  queryClient: QueryClient,
  snapshots: QueryCacheSnapshot[],
  queryKey: QueryKey,
  updater: (previous: TData | undefined) => TData | undefined
): void {
  const previous = queryClient.getQueryData<TData>(queryKey);
  const next = updater(previous);

  if (next === previous) {
    return;
  }

  snapshots.push({ queryKey, data: previous });
  queryClient.setQueryData(queryKey, next);
}

function takeQueryCacheSnapshots(
  queryClient: QueryClient,
  predicate: (queryKey: QueryKey) => boolean
): QueryCacheSnapshot[] {
  return queryClient
    .getQueryCache()
    .findAll({
      predicate: (query) => predicate(query.queryKey)
    })
    .map((query) => ({
      queryKey: query.queryKey,
      data: queryClient.getQueryData(query.queryKey)
    }));
}

export function restoreQueryCacheSnapshots(
  queryClient: QueryClient,
  snapshots: QueryCacheSnapshot[]
): void {
  for (let index = snapshots.length - 1; index >= 0; index -= 1) {
    const snapshot = snapshots[index]!;
    queryClient.setQueryData(snapshot.queryKey, snapshot.data);
  }
}

export function updateMatchingConvexQueryData<TData>(
  queryClient: QueryClient,
  queryName: string,
  updater: (
    previous: TData | undefined,
    args: Record<string, unknown> | null,
    queryKey: QueryKey
  ) => TData | undefined,
  rollbacks?: OptimisticCacheRollback[]
): void {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, queryName)
  });

  for (const query of queries) {
    setQueryDataWithOptionalOptimisticRollback<TData>(
      queryClient,
      query.queryKey,
      (previous) =>
        updater(previous, getConvexQueryArgs(query.queryKey), query.queryKey),
      rollbacks
    );
  }
}

export function updateMatchingConvexQueryDataWithSnapshots<TData>(
  queryClient: QueryClient,
  snapshots: QueryCacheSnapshot[],
  queryName: string,
  updater: (
    previous: TData | undefined,
    args: Record<string, unknown> | null,
    queryKey: QueryKey
  ) => TData | undefined
): void {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, queryName)
  });

  for (const query of queries) {
    setQueryDataWithSnapshot<TData>(
      queryClient,
      snapshots,
      query.queryKey,
      (previous) =>
        updater(previous, getConvexQueryArgs(query.queryKey), query.queryKey)
    );
  }
}

export function isConvexQueryKeyForFunctionNames(
  queryKey: readonly unknown[],
  names: ReadonlySet<string>
): boolean {
  return (
    queryKey[0] === CONVEX_QUERY &&
    typeof queryKey[1] === 'string' &&
    names.has(queryKey[1])
  );
}

export function updateMatchingConvexQueryDataForFunctionNames<TData>(
  queryClient: QueryClient,
  names: ReadonlySet<string>,
  updater: (
    previous: TData | undefined,
    args: Record<string, unknown> | null,
    queryKey: QueryKey,
    queryName: string
  ) => TData | undefined,
  rollbacks?: OptimisticCacheRollback[]
): void {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionNames(query.queryKey, names)
  });

  for (const query of queries) {
    const queryName =
      typeof query.queryKey[1] === 'string' ? query.queryKey[1] : '';
    setQueryDataWithOptionalOptimisticRollback<TData>(
      queryClient,
      query.queryKey,
      (previous) =>
        updater(
          previous,
          getConvexQueryArgs(query.queryKey),
          query.queryKey,
          queryName
        ),
      rollbacks
    );
  }
}

export function updateMatchingConvexQueryDataForFunctionNamesWithSnapshots<
  TData
>(
  queryClient: QueryClient,
  snapshots: QueryCacheSnapshot[],
  names: ReadonlySet<string>,
  updater: (
    previous: TData | undefined,
    args: Record<string, unknown> | null,
    queryKey: QueryKey,
    queryName: string
  ) => TData | undefined
): void {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionNames(query.queryKey, names)
  });

  for (const query of queries) {
    const queryName =
      typeof query.queryKey[1] === 'string' ? query.queryKey[1] : '';
    setQueryDataWithSnapshot<TData>(
      queryClient,
      snapshots,
      query.queryKey,
      (previous) =>
        updater(
          previous,
          getConvexQueryArgs(query.queryKey),
          query.queryKey,
          queryName
        )
    );
  }
}

export function takeConvexQuerySnapshotsForFunctionNames(
  queryClient: QueryClient,
  names: ReadonlySet<string>
): QueryCacheSnapshot[] {
  return takeQueryCacheSnapshots(queryClient, (queryKey) =>
    isConvexQueryKeyForFunctionNames(queryKey, names)
  );
}

export function invalidateConvexQueriesForFunctionNames(
  queryClient: QueryClient,
  names: ReadonlySet<string>
): Promise<void> {
  return queryClient.invalidateQueries({
    predicate: (query) =>
      isConvexQueryKeyForFunctionNames(query.queryKey, names)
  });
}

export function isConvexQueryKeyForFunctionName(
  queryKey: readonly unknown[],
  name: string
): queryKey is readonly [typeof CONVEX_QUERY, string, unknown] {
  return queryKey[0] === CONVEX_QUERY && queryKey[1] === name;
}

export function isConvexQueryKey(
  queryKey: readonly unknown[]
): queryKey is readonly [typeof CONVEX_QUERY, string, unknown] {
  return queryKey[0] === CONVEX_QUERY;
}

function getDefaultEntityId(value: unknown): string | null {
  return getRecordId(value);
}

function isEntityRecord(value: unknown): value is EntityRecord {
  return getDefaultEntityId(value) !== null;
}

function collectEntityRecords(value: unknown): EntityRecord[] {
  const entities: EntityRecord[] = [];
  const pushEntity = (candidate: unknown) => {
    if (isEntityRecord(candidate)) {
      entities.push(candidate);
    }
  };

  if (isEntityRecord(value)) {
    return [value];
  }

  if (!isRecord(value)) {
    return entities;
  }

  if (Array.isArray(value.data)) {
    value.data.forEach(pushEntity);
  }

  if (Array.isArray(value.visits)) {
    value.visits.forEach(pushEntity);
  }

  for (const key of [
    'entity',
    'item',
    'record',
    'adminUser',
    'allergy',
    'attachment',
    'branch',
    'dentist',
    'family',
    'invoice',
    'medicine',
    'notification',
    'patient',
    'prescription',
    'savedFilter',
    'staffMember',
    'stockItem',
    'subscription',
    'treatment',
    'visit'
  ]) {
    pushEntity(value[key]);
  }

  return entities;
}

function getComparableUpdatedAt(value: unknown): number | null {
  if (!isRecord(value)) {
    return null;
  }

  const updatedAt = value.updatedAt;
  if (typeof updatedAt === 'number' && Number.isFinite(updatedAt)) {
    return updatedAt;
  }
  if (typeof updatedAt !== 'string') {
    return null;
  }

  const timestamp = Date.parse(updatedAt);

  return Number.isFinite(timestamp) ? timestamp : null;
}

function shouldSkipStaleEntityMerge(
  existing: unknown,
  incoming: EntityRecord,
  options?: SyncMutationCacheOptions
): boolean {
  if (options?.skipIfTargetNewer !== true) {
    return false;
  }

  const existingUpdatedAt = getComparableUpdatedAt(existing);
  const incomingUpdatedAt = getComparableUpdatedAt(incoming);

  return (
    existingUpdatedAt !== null &&
    incomingUpdatedAt !== null &&
    existingUpdatedAt > incomingUpdatedAt
  );
}

function mergeEntityRecord(
  existing: EntityRecord,
  incoming: EntityRecord,
  options?: SyncMutationCacheOptions
): EntityRecord {
  return shouldSkipStaleEntityMerge(existing, incoming, options)
    ? existing
    : { ...existing, ...incoming };
}

function syncCacheValueWithEntities(
  value: unknown,
  entities: ReadonlyMap<string, EntityRecord>,
  options?: SyncMutationCacheOptions
): unknown {
  if (isEntityRecord(value)) {
    const entityId = getDefaultEntityId(value);
    const entity = entityId ? entities.get(entityId) : undefined;

    return entity ? mergeEntityRecord(value, entity, options) : value;
  }

  if (Array.isArray(value)) {
    let didChange = false;
    const data = value.map((entry) => {
      const entityId = getDefaultEntityId(entry);
      const entity = entityId ? entities.get(entityId) : undefined;
      if (!entity || !isRecord(entry)) {
        return entry;
      }

      didChange = true;

      return mergeEntityRecord(entry, entity, options);
    });

    return didChange ? data : value;
  }

  if (isRecord(value) && Array.isArray(value.data)) {
    let didChange = false;
    const data = value.data.map((entry) => {
      const entityId = getDefaultEntityId(entry);
      const entity = entityId ? entities.get(entityId) : undefined;
      if (!entity || !isRecord(entry)) {
        return entry;
      }

      didChange = true;

      return mergeEntityRecord(entry, entity, options);
    });

    return didChange ? { ...value, data } : value;
  }

  return value;
}

function getEntityId<TItem extends object>(
  item: TItem,
  options?: EntityCacheOptions<TItem>
): string | null {
  return options?.getId?.(item) ?? getDefaultEntityId(item);
}

function syncEntityInArray<TItem extends object>(
  data: TItem[],
  item: TItem,
  options?: EntityCacheOptions<TItem>
): TItem[] {
  const itemId = getEntityId(item, options);
  if (!itemId) {
    return data;
  }

  let didChange = false;
  const nextData = data.map((entry) => {
    if (getEntityId(entry, options) !== itemId) {
      return entry;
    }

    didChange = true;

    return { ...entry, ...item };
  });

  return didChange ? nextData : data;
}

function removeEntityFromArray<TItem extends object>(
  data: TItem[],
  id: string,
  options?: EntityCacheOptions<TItem>
): TItem[] {
  if (!data.some((entry) => getEntityId(entry, options) === id)) {
    return data;
  }

  return data.filter((entry) => getEntityId(entry, options) !== id);
}

export function syncEntityInConvexListQueries<TItem extends object>(
  queryClient: QueryClient,
  queryName: string,
  item: TItem,
  options?: EntityCacheOptions<TItem>
): void {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, queryName)
  });

  for (const query of queries) {
    queryClient.setQueryData<TItem[] | EntityListResponse<TItem>>(
      query.queryKey,
      (previous) => {
        if (!previous) {
          return previous;
        }

        if (Array.isArray(previous)) {
          return syncEntityInArray(previous, item, options);
        }

        if (!isRecord(previous) || !Array.isArray(previous.data)) {
          return previous;
        }

        const data = syncEntityInArray(previous.data as TItem[], item, options);
        if (data === previous.data) {
          return previous;
        }

        return {
          ...previous,
          data
        };
      }
    );
  }
}

export function removeEntityFromConvexListQueries<TItem extends object>(
  queryClient: QueryClient,
  queryName: string,
  id: string,
  options?: EntityCacheOptions<TItem>
): void {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, queryName)
  });

  for (const query of queries) {
    queryClient.setQueryData<TItem[] | EntityListResponse<TItem>>(
      query.queryKey,
      (previous) => {
        if (!previous) {
          return previous;
        }

        if (Array.isArray(previous)) {
          return removeEntityFromArray(previous, id, options);
        }

        if (!isRecord(previous) || !Array.isArray(previous.data)) {
          return previous;
        }

        const data = removeEntityFromArray(
          previous.data as TItem[],
          id,
          options
        );
        if (data === previous.data) {
          return previous;
        }

        return {
          ...previous,
          data,
          meta: updateMetaTotal(previous.meta, -1)
        };
      }
    );
  }
}

export function syncMutationResultToMatchingConvexCache(
  queryClient: QueryClient,
  result: unknown,
  options?: SyncMutationCacheOptions
): void {
  const entities = collectEntityRecords(result);
  if (entities.length === 0) {
    return;
  }

  const entityById = new Map<string, EntityRecord>();
  for (const entity of entities) {
    const entityId = getDefaultEntityId(entity);
    if (entityId) {
      entityById.set(entityId, entity);
    }
  }
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) => isConvexQueryKey(query.queryKey)
  });

  for (const query of queries) {
    queryClient.setQueryData(query.queryKey, (previous) =>
      syncCacheValueWithEntities(previous, entityById, options)
    );
  }
}

function pruneRecentMutationCacheReplays(nowMs: number): void {
  recentMutationCacheReplays = recentMutationCacheReplays.filter(
    (replay) => replay.expiresAt > nowMs
  );
}

export function rememberMutationResultForConvexCacheReplay(
  result: unknown,
  nowMs = Date.now()
): void {
  if (collectEntityRecords(result).length === 0) {
    return;
  }

  pruneRecentMutationCacheReplays(nowMs);
  recentMutationCacheReplays.push({
    result,
    expiresAt: nowMs + RECENT_MUTATION_CACHE_REPLAY_WINDOW_MS
  });

  if (recentMutationCacheReplays.length > MAX_RECENT_MUTATION_CACHE_REPLAYS) {
    recentMutationCacheReplays = recentMutationCacheReplays.slice(
      -MAX_RECENT_MUTATION_CACHE_REPLAYS
    );
  }
}

export function replayRecentMutationResultsToMatchingConvexCache(
  queryClient: QueryClient,
  nowMs = Date.now()
): void {
  pruneRecentMutationCacheReplays(nowMs);

  for (const replay of recentMutationCacheReplays) {
    syncMutationResultToMatchingConvexCache(queryClient, replay.result, {
      skipIfTargetNewer: true
    });
  }
}

const VISIT_CONVEX_QUERY_NAMES = new Set([
  getFunctionName(convexApi.visits.listDetailed),
  getFunctionName(convexApi.visits.getDetailed),
  getFunctionName(convexApi.visits.getToothHistoryByPatient),
  getFunctionName(convexApi.visits.getPatientPunctuality),
  getFunctionName(convexApi.dashboard.getTodayVisits)
]);
const VISIT_DERIVED_CONVEX_QUERY_NAMES = new Set([
  getFunctionName(convexApi.visits.getToothHistoryByPatient),
  getFunctionName(convexApi.visits.getPatientPunctuality),
  getFunctionName(convexApi.dashboard.getTodayVisits)
]);

export function invalidateVisitConvexQueries(
  queryClient: QueryClient
): Promise<void> {
  return invalidateConvexQueriesForFunctionNames(
    queryClient,
    VISIT_CONVEX_QUERY_NAMES
  );
}

export function invalidateVisitDerivedConvexQueries(
  queryClient: QueryClient
): Promise<void> {
  return invalidateConvexQueriesForFunctionNames(
    queryClient,
    VISIT_DERIVED_CONVEX_QUERY_NAMES
  );
}

const TREATMENT_PLAN_CONVEX_QUERY_NAMES = new Set([
  getFunctionName(convexApi.treatmentPlans.listDetailed),
  getFunctionName(convexApi.treatmentPlans.getDetailed)
]);

export function invalidateTreatmentPlanConvexQueries(
  queryClient: QueryClient
): Promise<void> {
  return invalidateConvexQueriesForFunctionNames(
    queryClient,
    TREATMENT_PLAN_CONVEX_QUERY_NAMES
  );
}

const INVOICE_CONVEX_QUERY_NAMES = new Set([
  getFunctionName(convexApi.invoices.listDetailedPage),
  getFunctionName(convexApi.invoices.getDetailed)
]);

export function invalidateInvoiceConvexQueries(
  queryClient: QueryClient
): Promise<void> {
  return invalidateConvexQueriesForFunctionNames(
    queryClient,
    INVOICE_CONVEX_QUERY_NAMES
  );
}

type SettingsUpdateCurrentUserSnapshot = FunctionReturnType<
  typeof convexApi.settings.updateCurrentUser
>;

type CurrentUserCachePatch = Partial<
  Pick<CurrentUser, 'name' | 'firstName' | 'lastName' | 'image'>
>;

function hasOwnPatchKey<T extends object, TKey extends keyof T>(
  patch: T,
  key: TKey
): patch is T & Required<Pick<T, TKey>> {
  return Object.prototype.hasOwnProperty.call(patch, key);
}

export function applyOptimisticCurrentUserPatchToCache(
  queryClient: QueryClient,
  patch: CurrentUserCachePatch
): OptimisticMutationSnapshot {
  const rollbacks: OptimisticCacheRollback[] = [];
  const { queryKey } = authQueries.currentUser(undefined, true);

  setQueryDataWithOptimisticRollback<CurrentUser | null>(
    queryClient,
    rollbacks,
    queryKey,
    (prev): CurrentUser | null | undefined => {
      if (prev == null) {
        return prev;
      }

      return {
        ...prev,
        ...(hasOwnPatchKey(patch, 'name') ? { name: patch.name } : {}),
        ...(hasOwnPatchKey(patch, 'firstName')
          ? { firstName: patch.firstName }
          : {}),
        ...(hasOwnPatchKey(patch, 'lastName')
          ? { lastName: patch.lastName }
          : {}),
        ...(hasOwnPatchKey(patch, 'image') ? { image: patch.image } : {})
      };
    }
  );

  return createOptimisticMutationSnapshot(queryClient, rollbacks, {});
}

export function applyOptimisticCurrentUserImageToCache(
  queryClient: QueryClient,
  image: string | undefined
): OptimisticMutationSnapshot {
  return applyOptimisticCurrentUserPatchToCache(queryClient, { image });
}

export function applySettingsUpdateToCurrentUserCache(
  queryClient: QueryClient,
  snapshot: SettingsUpdateCurrentUserSnapshot
): void {
  const { queryKey } = authQueries.currentUser(undefined, true);
  queryClient.setQueryData(
    queryKey,
    (prev: CurrentUser | null | undefined): CurrentUser | null | undefined => {
      if (prev == null) {
        return prev;
      }

      return { ...prev, ...snapshot };
    }
  );
}

export function applyCurrentUserImageToCache(
  queryClient: QueryClient,
  image: string | undefined
): void {
  const { queryKey } = authQueries.currentUser(undefined, true);
  queryClient.setQueryData(
    queryKey,
    (prev: CurrentUser | null | undefined): CurrentUser | null | undefined => {
      if (prev == null) {
        return prev;
      }

      return { ...prev, image };
    }
  );
}

interface ClinicProfileCachePatch {
  id: string;
  name?: string;
  slug?: string;
  logo?: string | null;
}

const CLINIC_PROFILE_CONVEX_QUERY_NAMES = new Set([
  getFunctionName(convexApi.clinics.getActive),
  getFunctionName(convexApi.clinics.get),
  getFunctionName(convexApi.clinics.listForSelection)
]);

const CLINIC_SELECTION_LIST_QUERY_NAME = getFunctionName(
  convexApi.clinics.listForSelection
);

function mergeActiveClinicProfilePatch(
  queryClient: QueryClient,
  patch: ClinicProfileCachePatch
): void {
  const { queryKey } = clinicQueries.active(undefined, true);
  queryClient.setQueryData(
    queryKey,
    (prev: ActiveClinicResponse | null | undefined) => {
      if (prev == null || prev.id !== patch.id) {
        return prev;
      }

      return {
        ...prev,
        ...(patch.name !== undefined ? { name: patch.name } : {}),
        ...(patch.slug !== undefined ? { slug: patch.slug } : {}),
        ...(hasOwnPatchKey(patch, 'logo') ? { logo: patch.logo } : {})
      };
    }
  );
}

function mergeClinicDetailProfilePatch(
  queryClient: QueryClient,
  patch: ClinicProfileCachePatch
): void {
  const { queryKey } = clinicQueries.detail(undefined, true);
  queryClient.setQueryData(
    queryKey,
    (prev: ClinicDetailResponse | undefined) => {
      if (prev == null || String(prev._id) !== String(patch.id)) {
        return prev;
      }

      return {
        ...prev,
        ...(patch.name !== undefined ? { name: patch.name } : {}),
        ...(patch.slug !== undefined ? { slug: patch.slug } : {}),
        ...(hasOwnPatchKey(patch, 'logo')
          ? { logo: patch.logo ?? undefined }
          : {})
      };
    }
  );
}

function mergeClinicSelectionListProfilePatch(
  queryClient: QueryClient,
  patch: ClinicProfileCachePatch
): void {
  updateMatchingConvexQueryData<ClinicListResponse>(
    queryClient,
    CLINIC_SELECTION_LIST_QUERY_NAME,
    (previous) => {
      if (!previous) {
        return previous;
      }

      let didChange = false;
      const next = previous.map((clinic) => {
        if (clinic.id !== patch.id) {
          return clinic;
        }

        didChange = true;

        return {
          ...clinic,
          ...(patch.name !== undefined ? { name: patch.name } : {}),
          ...(patch.slug !== undefined ? { slug: patch.slug } : {}),
          ...(hasOwnPatchKey(patch, 'logo') ? { logo: patch.logo } : {})
        };
      });

      return didChange ? next : previous;
    }
  );
}

export function applyOptimisticClinicProfileUpdateToCache(
  queryClient: QueryClient,
  patch: ClinicProfileCachePatch
): OptimisticMutationSnapshot {
  const snapshots = takeConvexQuerySnapshotsForFunctionNames(
    queryClient,
    CLINIC_PROFILE_CONVEX_QUERY_NAMES
  );

  mergeActiveClinicProfilePatch(queryClient, patch);
  mergeClinicDetailProfilePatch(queryClient, patch);
  mergeClinicSelectionListProfilePatch(queryClient, patch);

  return {
    rollback: () => restoreQueryCacheSnapshots(queryClient, snapshots)
  };
}

export async function syncClinicProfileMutationToCache(
  queryClient: QueryClient,
  snapshot: UpdateClinicResponse
): Promise<void> {
  mergeActiveClinicProfilePatch(queryClient, snapshot);
  mergeClinicDetailProfilePatch(queryClient, snapshot);
  await invalidateConvexQueriesForFunctionNames(
    queryClient,
    new Set([getFunctionName(convexApi.clinics.listForSelection)])
  );
}

function mergeActiveClinicLogoFromUpload(
  queryClient: QueryClient,
  logoUrl: string | null
): void {
  const activeClinic = queryClient.getQueryData<ActiveClinicResponse | null>(
    clinicQueries.active(undefined, true).queryKey
  );
  const detailClinic = queryClient.getQueryData<ClinicDetailResponse>(
    clinicQueries.detail(undefined, true).queryKey
  );
  const clinicId = activeClinic?.id ?? detailClinic?._id;

  if (!clinicId) {
    return;
  }

  const patch = {
    id: String(clinicId),
    logo: logoUrl
  };

  mergeActiveClinicProfilePatch(queryClient, patch);
  mergeClinicDetailProfilePatch(queryClient, patch);
  mergeClinicSelectionListProfilePatch(queryClient, patch);
}

export async function syncClinicLogoUploadToCache(
  queryClient: QueryClient,
  logoUrl: string | null
): Promise<void> {
  mergeActiveClinicLogoFromUpload(queryClient, logoUrl);
  await invalidateConvexQueriesForFunctionNames(
    queryClient,
    new Set([getFunctionName(convexApi.clinics.listForSelection)])
  );
}
