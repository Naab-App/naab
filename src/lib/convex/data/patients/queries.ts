import { api as convexApi } from '@/lib/convex/api';
import type {
  GetPatientsQueryParams,
  GetPatientsSummaryQueryParams,
  GetToothHistoryQueryParams,
  ToothHistoryResponse
} from '@/lib/convex/api';
import { castConvexArgs } from '@/lib/convex/cast-convex-args';
import { asConvexId, asConvexIdIfPresent } from '@/lib/convex/convex-ids';
import { convexQuery } from '@convex-dev/react-query';
import type { FunctionArgs } from 'convex/server';

type QueryArgsOrSkip<TArgs> = TArgs | 'skip';

const MINUTE = 60 * 1000;

export const patientRetentionMs = {
  list: 5 * MINUTE,
  summary: 5 * MINUTE,
  detail: 5 * MINUTE,
  dentists: 5 * MINUTE,
  toothHistory: 2 * MINUTE
} as const;

export function toPatientListArgs(
  params?: GetPatientsQueryParams
): FunctionArgs<typeof convexApi.patients.list> {
  return castConvexArgs<FunctionArgs<typeof convexApi.patients.list>>({
    page: params?.page,
    limit: params?.limit,
    search: params?.search,
    filter: params?.filter,
    isActive: params?.isActive,
    gender: params?.gender,
    familyId: params?.familyId,
    primaryDentistId: params?.primaryDentistId,
    sortBy: params?.sortBy,
    sortOrder: params?.sortOrder
  });
}

export function toPatientListRequestArgs(
  params?: GetPatientsQueryParams
): FunctionArgs<typeof convexApi.patients.list> {
  return {
    ...toPatientListArgs(params),
    familyId: asConvexIdIfPresent('families', params?.familyId),
    primaryDentistId: asConvexIdIfPresent('dentists', params?.primaryDentistId)
  };
}

export function toPatientsSummaryArgs(
  params?: GetPatientsSummaryQueryParams
): FunctionArgs<typeof convexApi.patients.getSummary> {
  return castConvexArgs<FunctionArgs<typeof convexApi.patients.getSummary>>({
    page: params?.page,
    limit: params?.limit,
    search: params?.search
  });
}

export function toPatientArgs(
  patientId: string
): FunctionArgs<typeof convexApi.patients.get> {
  return castConvexArgs<FunctionArgs<typeof convexApi.patients.get>>({
    patientId
  });
}

export function toPatientRequestArgs(
  patientId: string
): FunctionArgs<typeof convexApi.patients.get> {
  return {
    patientId: asConvexId('patients', patientId)
  };
}

export function toPatientDentistsArgs(
  patientId: string
): FunctionArgs<typeof convexApi.patients.getDentists> {
  return castConvexArgs<FunctionArgs<typeof convexApi.patients.getDentists>>({
    patientId
  });
}

export function toPatientDentistsRequestArgs(
  patientId: string
): FunctionArgs<typeof convexApi.patients.getDentists> {
  return {
    patientId: asConvexId('patients', patientId)
  };
}

export function toToothHistoryArgs(
  patientId: string
): FunctionArgs<typeof convexApi.visits.getToothHistoryByPatient> {
  return castConvexArgs<
    FunctionArgs<typeof convexApi.visits.getToothHistoryByPatient>
  >({
    patientId
  });
}

export function toToothHistoryRequestArgs(
  patientId: string
): FunctionArgs<typeof convexApi.visits.getToothHistoryByPatient> {
  return {
    patientId: asConvexId('patients', patientId)
  };
}

export function filterToothHistory(
  data: ToothHistoryResponse | undefined,
  toothNumber: GetToothHistoryQueryParams['toothNumber']
): ToothHistoryResponse | undefined {
  if (data === undefined || toothNumber === undefined) {
    return data;
  }

  return {
    data: data.data.filter((entry) => entry.toothNumber === toothNumber)
  };
}

export const queries = {
  list: (params?: QueryArgsOrSkip<GetPatientsQueryParams>) => ({
    ...convexQuery(
      convexApi.patients.list,
      params === 'skip' ? 'skip' : toPatientListArgs(params)
    ),
    gcTime: patientRetentionMs.list
  }),

  summary: (params?: QueryArgsOrSkip<GetPatientsSummaryQueryParams>) => ({
    ...convexQuery(
      convexApi.patients.getSummary,
      params === 'skip' ? 'skip' : toPatientsSummaryArgs(params)
    ),
    gcTime: patientRetentionMs.summary
  }),

  detail: (patientId: string | 'skip') => ({
    ...convexQuery(
      convexApi.patients.get,
      patientId === 'skip' ? 'skip' : toPatientArgs(patientId)
    ),
    gcTime: patientRetentionMs.detail
  }),

  dentists: (patientId: string | 'skip') => ({
    ...convexQuery(
      convexApi.patients.getDentists,
      patientId === 'skip' ? 'skip' : toPatientDentistsArgs(patientId)
    ),
    gcTime: patientRetentionMs.dentists
  }),

  toothHistory: (patientId: string | 'skip') => ({
    ...convexQuery(
      convexApi.visits.getToothHistoryByPatient,
      patientId === 'skip' ? 'skip' : toToothHistoryArgs(patientId)
    ),
    gcTime: patientRetentionMs.toothHistory
  })
};
