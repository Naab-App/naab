import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { keys } from './keys';
import { functions } from './requests';
import type {
  GetPatientsQueryParams,
  GetPatientsSummaryQueryParams,
  GetToothHistoryQueryParams
} from './types';

export const queryOptions = {
  list: (params?: GetPatientsQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.list(params),
      queryFn: () => functions.getPatients(params),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    }),
  summary: (params?: GetPatientsSummaryQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.summary(params),
      queryFn: () => functions.getPatientsSummary(params),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    }),
  detail: (patientId: string) =>
    tanstackQueryOptions({
      queryKey: keys.detail(patientId),
      queryFn: () => functions.getPatient(patientId),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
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
    })
};

export const patientsListQueryOptions = queryOptions.list;
export const patientsSummaryQueryOptions = queryOptions.summary;
export const patientDetailQueryOptions = queryOptions.detail;
export const patientDentistsQueryOptions = queryOptions.dentists;
export const toothHistoryQueryOptions = queryOptions.toothHistory;
