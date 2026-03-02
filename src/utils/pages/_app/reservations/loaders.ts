import { api } from '@/api';
import { PERMISSIONS } from '@/constants/core/permissions';
import {
  ensureQueryDataWithRevalidation,
  getCachedAppData,
  prefetchQueries
} from '@/utils/core/route-guards';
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

  const visitsData = await ensureQueryDataWithRevalidation(
    api.visits.queryOptions.list({
      start: visitsRange.start,
      end: visitsRange.end
    })
  );
  const visitDentistIds = visitsData.data.map((visit) => visit.dentistId);
  const visitPatientIds = visitsData.data.map((visit) => visit.patientId);

  const dentistMustInclude = buildMustIncludeParam([
    ...visitDentistIds,
    ctx.deps.dentistId,
    permissionsData?.dentistId
  ]);
  const patientMustInclude = buildMustIncludeParam(visitPatientIds);

  await prefetchQueries(permissionsData, [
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
    ],
    [
      PERMISSIONS.PATIENTS_READ,
      api.patients.queryOptions.summary({ page: 1, limit: 100 })
    ],
    [
      PERMISSIONS.BRANCHES_READ,
      api.branches.queryOptions.list({ limit: 100, isActive: true })
    ]
  ]);
}
