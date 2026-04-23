import { queryOptions } from '@/lib/convex/live-state';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { keys } from './keys';
import {
  getPatientPunctualityFn,
  getToothHistoryFn,
  getVisitFn,
  getVisitsFn
} from './requests';

import type { VisitListFilters } from '../common/api-types';

export function visitsListQueryOptions(filters: VisitListFilters) {
  return queryOptions({
    queryKey: keys.list(filters),
    queryFn: () => getVisitsFn(filters),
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

export function patientPunctualityQueryOptions(patientId: string) {
  return queryOptions({
    queryKey: keys.punctualityByPatient(patientId),
    queryFn: () => getPatientPunctualityFn(patientId),
    staleTime: STALE_TIME.DEFAULT,
    gcTime: GC_TIME.DEFAULT
  });
}

export const visitsQueryOptions = {
  list: visitsListQueryOptions,
  detail: visitDetailQueryOptions,
  toothHistory: toothHistoryQueryOptions,
  patientPunctuality: patientPunctualityQueryOptions
};
