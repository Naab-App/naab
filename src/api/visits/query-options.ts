import { queryOptions } from '@tanstack/react-query';

import { keys } from './keys';
import { getToothHistoryFn, getVisitFn, getVisitsByDateFn, getVisitsByDateRangeFn, getVisitsFn } from './requests';
import type { GetVisitsByDateParams, GetVisitsByDateRangeParams, GetVisitsQueryParams } from './types';

export function visitsListQueryOptions(params: GetVisitsQueryParams) {
  return queryOptions({
    queryKey: keys.list(params),
    queryFn: () => getVisitsFn(params),
  });
}

export function visitsByDateRangeQueryOptions(params: GetVisitsByDateRangeParams) {
  return queryOptions({
    queryKey: keys.byDateRangeParams(params),
    queryFn: () => getVisitsByDateRangeFn(params),
  });
}

export function visitsByDateQueryOptions(params: GetVisitsByDateParams) {
  return queryOptions({
    queryKey: keys.byDateParams(params),
    queryFn: () => getVisitsByDateFn(params),
  });
}

export function visitDetailQueryOptions(visitId: string) {
  return queryOptions({
    queryKey: keys.detail(visitId),
    queryFn: () => getVisitFn(visitId),
  });
}

export function toothHistoryQueryOptions(patientId: string) {
  return queryOptions({
    queryKey: keys.toothHistoryByPatient(patientId),
    queryFn: () => getToothHistoryFn(patientId),
  });
}

export const visitsQueryOptions = {
  list: visitsListQueryOptions,
  byDateRange: visitsByDateRangeQueryOptions,
  byDate: visitsByDateQueryOptions,
  detail: visitDetailQueryOptions,
  toothHistory: toothHistoryQueryOptions,
};
