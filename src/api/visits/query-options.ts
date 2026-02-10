import { queryOptions } from '@tanstack/react-query';

import { GC_TIME, STALE_TIME } from '../common';
import { keys } from './keys';
import {
  getToothHistoryFn,
  getVisitFn,
  getVisitsByDateFn,
  getVisitsByDateRangeFn,
  getVisitsFn
} from './requests';
import type {
  GetVisitsByDateParams,
  GetVisitsByDateRangeParams,
  GetVisitsQueryParams
} from './types';

export function visitsListQueryOptions(params: GetVisitsQueryParams) {
  return queryOptions({
    queryKey: keys.list(params),
    queryFn: () => getVisitsFn(params),
    staleTime: STALE_TIME.DEFAULT,
    gcTime: GC_TIME.DEFAULT
  });
}

export function visitsByDateRangeQueryOptions(
  params: GetVisitsByDateRangeParams
) {
  return queryOptions({
    queryKey: keys.byDateRangeParams(params),
    queryFn: () => getVisitsByDateRangeFn(params),
    staleTime: STALE_TIME.DEFAULT,
    gcTime: GC_TIME.DEFAULT
  });
}

export function visitsByDateQueryOptions(params: GetVisitsByDateParams) {
  return queryOptions({
    queryKey: keys.byDateParams(params),
    queryFn: () => getVisitsByDateFn(params),
    staleTime: STALE_TIME.DEFAULT,
    gcTime: GC_TIME.DEFAULT
  });
}

export function visitDetailQueryOptions(visitId: string) {
  return queryOptions({
    queryKey: keys.detail(visitId),
    queryFn: () => getVisitFn(visitId),
    staleTime: STALE_TIME.DEFAULT,
    gcTime: GC_TIME.DEFAULT
  });
}

export function toothHistoryQueryOptions(patientId: string) {
  return queryOptions({
    queryKey: keys.toothHistoryByPatient(patientId),
    queryFn: () => getToothHistoryFn(patientId),
    staleTime: STALE_TIME.LONG,
    gcTime: GC_TIME.LONG
  });
}

export const visitsQueryOptions = {
  list: visitsListQueryOptions,
  byDateRange: visitsByDateRangeQueryOptions,
  byDate: visitsByDateQueryOptions,
  detail: visitDetailQueryOptions,
  toothHistory: toothHistoryQueryOptions
};
