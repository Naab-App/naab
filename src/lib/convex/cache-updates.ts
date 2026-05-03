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

const VISIT_CONVEX_QUERY_NAMES = new Set([
  getFunctionName(convexApi.visits.listDetailed),
  getFunctionName(convexApi.visits.getDetailed),
  getFunctionName(convexApi.visits.getToothHistoryByPatient),
  getFunctionName(convexApi.visits.getPatientPunctuality)
]);

export function invalidateVisitConvexQueries(
  queryClient: QueryClient
): Promise<void> {
  return invalidateConvexQueriesForFunctionNames(
    queryClient,
    VISIT_CONVEX_QUERY_NAMES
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
