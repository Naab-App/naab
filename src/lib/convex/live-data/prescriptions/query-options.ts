import { queryOptions } from '@/lib/convex/live-state';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { keys } from './keys';
import { getPrescriptionFn, getPrescriptionsForPatient } from './requests';
import type { GetPrescriptionsFilters } from '../common/api-types';

export function prescriptionsListQueryOptions(
  filters: GetPrescriptionsFilters
) {
  return queryOptions({
    queryKey: keys.list(filters),
    queryFn: () => getPrescriptionsForPatient(filters.patientId),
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
