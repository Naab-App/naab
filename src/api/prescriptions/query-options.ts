import { queryOptions } from '@tanstack/react-query';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { keys } from './keys';
import { getPrescriptionFn, getPrescriptionsFn } from './requests';
import type { PrescriptionListFilters } from './types';

export function prescriptionsListQueryOptions(
  filters: PrescriptionListFilters
) {
  return queryOptions({
    queryKey: keys.list(filters),
    queryFn: () => getPrescriptionsFn(filters),
    staleTime: STALE_TIME.DEFAULT,
    gcTime: GC_TIME.DEFAULT
  });
}

export function prescriptionDetailQueryOptions(prescriptionId: string) {
  return queryOptions({
    queryKey: keys.detail(prescriptionId),
    queryFn: () => getPrescriptionFn(prescriptionId),
    staleTime: STALE_TIME.DEFAULT,
    gcTime: GC_TIME.DEFAULT
  });
}

export const prescriptionsQueryOptions = {
  list: prescriptionsListQueryOptions,
  detail: prescriptionDetailQueryOptions
};
