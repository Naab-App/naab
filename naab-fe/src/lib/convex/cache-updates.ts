import { api as convexApi } from '@/lib/convex/api';
import { queries as authQueries } from '@/lib/convex/data/auth/queries';
import type { CurrentUser } from '@/lib/convex/data/auth/types';
import { queries as clinicQueries } from '@/lib/convex/data/clinics/queries';
import type {
  ActiveClinicResponse,
  ClinicDetailResponse,
  UpdateClinicResponse
} from '@/lib/convex/data/clinics/types';
import type { QueryClient, QueryKey } from '@tanstack/react-query';
import type { FunctionReturnType } from 'convex/server';
import { getFunctionName } from 'convex/server';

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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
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

function isConvexQueryKey(queryKey: readonly unknown[]): boolean {
  return queryKey[0] === CONVEX_QUERY;
}

function getDefaultEntityId(value: unknown): string | null {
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

function syncCacheValueWithEntities(
  value: unknown,
  entities: ReadonlyMap<string, EntityRecord>
): unknown {
  if (isEntityRecord(value)) {
    const entityId = getDefaultEntityId(value);
    const entity = entityId ? entities.get(entityId) : undefined;

    return entity ? { ...value, ...entity } : value;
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

      return { ...entry, ...entity };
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

      return { ...entry, ...entity };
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

function updateMetaTotal(meta: unknown, delta: number): unknown {
  if (!isRecord(meta) || typeof meta.total !== 'number') {
    return meta;
  }

  return {
    ...meta,
    total: Math.max(0, meta.total + delta)
  };
}

export function setConvexQueryData<TData>(
  queryClient: QueryClient,
  queryKey: QueryKey,
  data: TData
): void {
  queryClient.setQueryData(queryKey, data);
}

export function syncEntityInConvexDetailQuery<TItem extends object>(
  queryClient: QueryClient,
  queryKey: QueryKey,
  item: TItem
): void {
  queryClient.setQueryData(queryKey, item);
}

export function removeConvexDetailQuery(
  queryClient: QueryClient,
  queryKey: QueryKey
): void {
  queryClient.removeQueries({
    queryKey,
    exact: true
  });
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
  result: unknown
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
      syncCacheValueWithEntities(previous, entityById)
    );
  }
}

const VISIT_CONVEX_QUERY_NAMES = new Set([
  getFunctionName(convexApi.visits.listDetailed),
  getFunctionName(convexApi.visits.getDetailed),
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

export type SettingsUpdateCurrentUserSnapshot = FunctionReturnType<
  typeof convexApi.settings.updateCurrentUser
>;

export function applySettingsUpdateToCurrentUserCache(
  queryClient: QueryClient,
  snapshot: SettingsUpdateCurrentUserSnapshot
): void {
  const { queryKey } = authQueries.currentUser(undefined, true);
  queryClient.setQueryData(queryKey, (prev: CurrentUser | null | undefined) => {
    if (prev == null) {
      return prev;
    }

    return { ...prev, ...snapshot } as CurrentUser;
  });
}

export function applyCurrentUserImageToCache(
  queryClient: QueryClient,
  image: string | undefined
): void {
  const { queryKey } = authQueries.currentUser(undefined, true);
  queryClient.setQueryData(queryKey, (prev: CurrentUser | null | undefined) => {
    if (prev == null) {
      return prev;
    }

    return { ...prev, image } as CurrentUser;
  });
}

export function mergeActiveClinicAfterProfileUpdate(
  queryClient: QueryClient,
  snapshot: UpdateClinicResponse
): void {
  const { queryKey } = clinicQueries.active(undefined, true);
  queryClient.setQueryData(
    queryKey,
    (prev: ActiveClinicResponse | null | undefined) => {
      if (prev == null || prev.id !== snapshot.id) {
        return prev;
      }

      return {
        ...prev,
        ...snapshot,
        branchesCount: prev.branchesCount
      };
    }
  );
}

export function mergeClinicDetailAfterProfileUpdate(
  queryClient: QueryClient,
  snapshot: UpdateClinicResponse
): void {
  const { queryKey } = clinicQueries.detail(undefined, true);
  queryClient.setQueryData(
    queryKey,
    (prev: ClinicDetailResponse | undefined) => {
      if (prev == null || String(prev._id) !== String(snapshot.id)) {
        return prev;
      }

      return {
        ...prev,
        name: snapshot.name,
        slug: snapshot.slug,
        logo: snapshot.logo ?? undefined
      } as ClinicDetailResponse;
    }
  );
}

export async function syncClinicProfileMutationToCache(
  queryClient: QueryClient,
  snapshot: UpdateClinicResponse
): Promise<void> {
  mergeActiveClinicAfterProfileUpdate(queryClient, snapshot);
  mergeClinicDetailAfterProfileUpdate(queryClient, snapshot);
  await invalidateConvexQueriesForFunctionNames(
    queryClient,
    new Set([getFunctionName(convexApi.clinics.listForSelection)])
  );
}

export function mergeActiveClinicLogoFromUpload(
  queryClient: QueryClient,
  logoUrl: string | null
): void {
  const logo = logoUrl;
  const { queryKey } = clinicQueries.active(undefined, true);
  queryClient.setQueryData(
    queryKey,
    (prev: ActiveClinicResponse | null | undefined) => {
      if (prev == null) {
        return prev;
      }

      return { ...prev, logo };
    }
  );

  const { queryKey: detailKey } = clinicQueries.detail(undefined, true);
  queryClient.setQueryData(
    detailKey,
    (prev: ClinicDetailResponse | undefined) => {
      if (prev == null) {
        return prev;
      }

      return {
        ...prev,
        logo: logo ?? undefined
      } as ClinicDetailResponse;
    }
  );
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
