import {
  infiniteQueryOptions,
  queryOptions as tanstackQueryOptions
} from '@/lib/convex/live-state';

import { GC_TIME, STALE_TIME } from '../common/constants';
import {
  PATIENTS_QUERY_GC_TIME,
  PATIENTS_QUERY_STALE_TIME
} from './cache-policy';

import { keys } from './keys';
import { functions } from './requests';
import type {
  GetPatientsQueryParams,
  GetPatientsSummaryQueryParams,
  GetToothHistoryQueryParams
} from '../common/api-types';

const PATIENTS_SUMMARY_PAGE_SIZE = 20;

export const queryOptions = {
  list: (params?: GetPatientsQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.list(params),
      queryFn: () => functions.getPatients(params),
      staleTime: PATIENTS_QUERY_STALE_TIME,
      gcTime: PATIENTS_QUERY_GC_TIME
    }),
  summary: (params?: GetPatientsSummaryQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.summary(params),
      queryFn: () => functions.getPatientsSummary(params),
      staleTime: PATIENTS_QUERY_STALE_TIME,
      gcTime: PATIENTS_QUERY_GC_TIME
    }),
  detail: (patientId: string) =>
    tanstackQueryOptions({
      queryKey: keys.detail(patientId),
      queryFn: () => functions.getPatient(patientId),
      staleTime: PATIENTS_QUERY_STALE_TIME,
      gcTime: PATIENTS_QUERY_GC_TIME
    }),
  dentists: (patientId: string) =>
    tanstackQueryOptions({
      queryKey: keys.patientDentists(patientId),
      queryFn: () => functions.getPatientDentists(patientId),
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG
    }),
  toothHistory: (patientId: string, params?: GetToothHistoryQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.patientToothHistory(patientId, params),
      queryFn: () => functions.getToothHistory(patientId, params),
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG
    }),
  infiniteSummary: (params: { search?: string; limit?: number }) =>
    infiniteQueryOptions({
      queryKey: keys.infiniteSummary(params),
      queryFn: ({ pageParam }) =>
        functions.getPatientsSummary({
          search: params.search || undefined,
          page: pageParam,
          limit: params.limit ?? PATIENTS_SUMMARY_PAGE_SIZE
        }),
      initialPageParam: 1,
      getNextPageParam: (lastPage) =>
        lastPage.meta.hasNextPage ? lastPage.meta.page + 1 : undefined,
      staleTime: PATIENTS_QUERY_STALE_TIME,
      gcTime: PATIENTS_QUERY_GC_TIME
    })
};

export const patientsListQueryOptions = queryOptions.list;
export const patientsSummaryQueryOptions = queryOptions.summary;
export const patientsInfiniteSummaryQueryOptions = queryOptions.infiniteSummary;
export const patientDetailQueryOptions = queryOptions.detail;
export const patientDentistsQueryOptions = queryOptions.dentists;
export const toothHistoryQueryOptions = queryOptions.toothHistory;
