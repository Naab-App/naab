import { api as convexApi } from '@/lib/convex/api';
import { queries as authQueries } from '@/lib/convex/data/auth/queries';
import type { CurrentUser } from '@/lib/convex/data/auth/types';
import { queries as clinicQueries } from '@/lib/convex/data/clinics/queries';
import type {
  ActiveClinicResponse,
  ClinicDetailResponse,
  UpdateClinicResponse
} from '@/lib/convex/data/clinics/types';
import type { QueryClient } from '@tanstack/react-query';
import type { FunctionReturnType } from 'convex/server';
import { getFunctionName } from 'convex/server';

const CONVEX_QUERY = 'convexQuery' as const;
interface EntityWithId {
  id: string;
}

type EntityRecord = EntityWithId & Record<string, unknown>;

interface EntityListResponse<TItem extends EntityWithId> {
  data: TItem[];
  meta?: unknown;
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

function isConvexQueryKeyForFunctionName(
  queryKey: readonly unknown[],
  name: string
): queryKey is readonly [typeof CONVEX_QUERY, string, unknown] {
  return queryKey[0] === CONVEX_QUERY && queryKey[1] === name;
}

function isConvexQueryKey(queryKey: readonly unknown[]): boolean {
  return queryKey[0] === CONVEX_QUERY;
}

function isEntityRecord(value: unknown): value is EntityRecord {
  return isRecord(value) && typeof value.id === 'string';
}

function collectEntityRecords(value: unknown): EntityRecord[] {
  if (isEntityRecord(value)) {
    return [value];
  }

  if (!isRecord(value) || !Array.isArray(value.data)) {
    return [];
  }

  return value.data.filter(isEntityRecord);
}

function syncCacheValueWithEntities(
  value: unknown,
  entities: ReadonlyMap<string, EntityRecord>
): unknown {
  if (isEntityRecord(value)) {
    const entity = entities.get(value.id);

    return entity ? { ...value, ...entity } : value;
  }

  if (!isRecord(value) || !Array.isArray(value.data)) {
    return value;
  }

  let didChange = false;
  const data = value.data.map((entry) => {
    if (!isEntityRecord(entry)) {
      return entry;
    }

    const entity = entities.get(entry.id);
    if (!entity) {
      return entry;
    }

    didChange = true;

    return { ...entry, ...entity };
  });

  return didChange ? { ...value, data } : value;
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

export function syncEntityInConvexListQueries<TItem extends EntityWithId>(
  queryClient: QueryClient,
  queryName: string,
  item: TItem
): void {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, queryName)
  });

  for (const query of queries) {
    queryClient.setQueryData<EntityListResponse<TItem>>(
      query.queryKey,
      (previous) => {
        if (!previous) {
          return previous;
        }

        const existingIndex = previous.data.findIndex(
          (entry) => entry.id === item.id
        );
        if (existingIndex === -1) {
          return previous;
        }

        return {
          ...previous,
          data: previous.data.map((entry) =>
            entry.id === item.id ? item : entry
          )
        };
      }
    );
  }
}

export function removeEntityFromConvexListQueries<TItem extends EntityWithId>(
  queryClient: QueryClient,
  queryName: string,
  id: string
): void {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, queryName)
  });

  for (const query of queries) {
    queryClient.setQueryData<EntityListResponse<TItem>>(
      query.queryKey,
      (previous) => {
        if (!previous || !previous.data.some((entry) => entry.id === id)) {
          return previous;
        }

        return {
          ...previous,
          data: previous.data.filter((entry) => entry.id !== id),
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

  const entityById = new Map(entities.map((entity) => [entity.id, entity]));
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
