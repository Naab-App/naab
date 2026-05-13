import { queries as branchQueries } from '@/lib/convex/data/branches/queries';
import { queries as clinicQueries } from '@/lib/convex/data/clinics/queries';
import { queries as dentistQueries } from '@/lib/convex/data/dentists/queries';
import { queries as patientQueries } from '@/lib/convex/data/patients/queries';
import { queries as subscriptionQueries } from '@/lib/convex/data/subscriptions/queries';
import { queries as userPreferencesQueries } from '@/lib/convex/data/user-preferences/queries';
import type {
  FetchQueryOptions,
  QueryClient,
  QueryKey
} from '@tanstack/react-query';
import {
  CREATE_VISIT_DIALOG_BRANCH_LIMIT,
  CREATE_VISIT_DIALOG_DENTIST_SUMMARY_LIMIT,
  CREATE_VISIT_DIALOG_PATIENT_SUMMARY_LIMIT
} from '@/constants/core/create-visit-dialog';
import {
  type ServerUserPreferences,
  useUserPreferencesStore
} from '@/stores/user-preferences';

function prefetchQuery<TQueryFnData, TError, TData, TQueryKey extends QueryKey>(
  queryClient: QueryClient,
  options: FetchQueryOptions<TQueryFnData, TError, TData, TQueryKey>
): Promise<unknown> {
  return queryClient.prefetchQuery(options).catch(() => undefined);
}

export async function warmCreateVisitDialogData(
  queryClient: QueryClient
): Promise<void> {
  await Promise.all([
    prefetchQuery(
      queryClient,
      patientQueries.summary({
        page: 1,
        limit: CREATE_VISIT_DIALOG_PATIENT_SUMMARY_LIMIT,
        search: undefined
      })
    ),
    prefetchQuery(
      queryClient,
      dentistQueries.summary({
        page: 1,
        limit: CREATE_VISIT_DIALOG_DENTIST_SUMMARY_LIMIT
      })
    ),
    prefetchQuery(
      queryClient,
      branchQueries.list({
        limit: CREATE_VISIT_DIALOG_BRANCH_LIMIT,
        isActive: true
      })
    )
  ]);
}

export async function warmUpgradeReminderData(
  queryClient: QueryClient
): Promise<void> {
  await Promise.all([
    prefetchQuery(queryClient, clinicQueries.active()),
    prefetchQuery(queryClient, subscriptionQueries.active())
  ]);
}

export async function warmUserPreferencesData(
  queryClient: QueryClient
): Promise<void> {
  const preferences = await queryClient
    .fetchQuery(userPreferencesQueries.current())
    .catch(() => null);

  if (!preferences) {
    return;
  }

  const store = useUserPreferencesStore.getState();
  if (store.isRemoteSyncPaused) {
    return;
  }

  store.syncFromServer(preferences as ServerUserPreferences);
}

export async function warmSelectClinicRouteData(
  queryClient: QueryClient
): Promise<void> {
  await Promise.all([
    prefetchQuery(queryClient, clinicQueries.list()),
    prefetchQuery(queryClient, clinicQueries.active())
  ]);
}

export async function warmAppShellData(
  queryClient: QueryClient
): Promise<void> {
  await Promise.all([
    warmUserPreferencesData(queryClient),
    warmUpgradeReminderData(queryClient),
    warmCreateVisitDialogData(queryClient)
  ]);
}
