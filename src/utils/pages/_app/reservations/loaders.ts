import { api } from '@/api';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { PERMISSIONS } from '@/constants/core/permissions';
import { hasPermission } from '@/utils/core/permission-evaluator';
import {
  ensureQueryDataWithRevalidation,
  getCachedAppData,
  prefetchQueries
} from '@/utils/core/route-guards';
import { runLoaderPrefetchPlan } from '@/utils/core/loader-prefetch';
import { getVisitsDateRangeIso } from '@/utils/pages/_app/loaders';

function buildMustIncludeParam(ids: Array<string | null | undefined>): string {
  return Array.from(new Set(ids.filter((id): id is string => Boolean(id))))
    .sort()
    .join(',');
}

function buildQueryParamsFromMustInclude(
  mustInclude: string
): { mustInclude: string } | undefined {
  if (!mustInclude) {
    return undefined;
  }

  return { mustInclude };
}

export interface ReservationsLoaderDeps {
  dentistId?: string | null;
}

export async function loader(ctx: {
  deps: ReservationsLoaderDeps;
}): Promise<void> {
  const { permissionsData } = getCachedAppData();
  const visitsRange = getVisitsDateRangeIso();
  const visitsPromise = ensureQueryDataWithRevalidation(
    api.visits.queryOptions.list({
      start: visitsRange.start,
      end: visitsRange.end
    })
  );
  const independentPrefetchPromise = prefetchQueries(permissionsData, [
    [
      PERMISSIONS.DENTISTS_READ,
      api.dentists.queryOptions.summary({ page: 1, limit: 100 })
    ],
    [
      PERMISSIONS.BRANCHES_READ,
      api.branches.queryOptions.list({ limit: 100, isActive: true })
    ]
  ]);
  const deferredPrefetches: Promise<unknown>[] = [];

  if (
    permissionsData &&
    hasPermission(permissionsData, PERMISSIONS.PATIENTS_READ)
  ) {
    deferredPrefetches.push(
      queryClient.prefetchInfiniteQuery(
        api.patients.queryOptions.infiniteSummary({ search: '', limit: 20 })
      )
    );
  }

  const visitsData = await visitsPromise;
  const visitDentistIds = visitsData.data.map((visit) => visit.dentistId);
  const visitPatientIds = visitsData.data.map((visit) => visit.patientId);

  const dentistMustInclude = buildMustIncludeParam([
    ...visitDentistIds,
    ctx.deps.dentistId,
    permissionsData?.dentistId
  ]);
  const patientMustInclude = buildMustIncludeParam(visitPatientIds);

  const criticalPrefetchPromise = prefetchQueries(permissionsData, [
    [
      PERMISSIONS.DENTISTS_READ,
      api.dentists.queryOptions.list(
        buildQueryParamsFromMustInclude(dentistMustInclude)
      )
    ],
    [
      PERMISSIONS.PATIENTS_READ,
      api.patients.queryOptions.list(
        buildQueryParamsFromMustInclude(patientMustInclude)
      )
    ]
  ]);

  await runLoaderPrefetchPlan({
    critical: [independentPrefetchPromise, criticalPrefetchPromise] as const,
    deferred: deferredPrefetches
  });
}
