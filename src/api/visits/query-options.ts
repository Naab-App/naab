import { queryOptions } from '@tanstack/react-query';

import { keys } from './keys';
import { getToothHistoryFn, getVisitFn, getVisitsFn } from './requests';
import type { GetVisitsQueryParams } from './types';

export function visitsListQueryOptions(params: GetVisitsQueryParams) {
  return queryOptions({
    queryKey: keys.list(params),
    queryFn: () => getVisitsFn(params),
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
  detail: visitDetailQueryOptions,
  toothHistory: toothHistoryQueryOptions,
};
