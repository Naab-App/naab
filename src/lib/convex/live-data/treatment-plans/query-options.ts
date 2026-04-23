import { queryOptions } from '@/lib/convex/live-state';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { keys } from './keys';
import { getTreatmentPlanFn, getTreatmentPlansFn } from './requests';
import type { GetTreatmentPlansQueryParams } from '../common/api-types';

export function treatmentPlansListQueryOptions(
  filters?: GetTreatmentPlansQueryParams
) {
  return queryOptions({
    queryKey: keys.list(filters),
    queryFn: () => getTreatmentPlansFn(filters),
    staleTime: STALE_TIME.DEFAULT,
    gcTime: GC_TIME.DEFAULT
  });
}

export function treatmentPlanDetailQueryOptions(treatmentPlanId: string) {
  return queryOptions({
    queryKey: keys.detail(treatmentPlanId),
    queryFn: () => getTreatmentPlanFn(treatmentPlanId),
    staleTime: STALE_TIME.DEFAULT,
    gcTime: GC_TIME.DEFAULT
  });
}

export const treatmentPlansQueryOptions = {
  list: treatmentPlansListQueryOptions,
  detail: treatmentPlanDetailQueryOptions
};
