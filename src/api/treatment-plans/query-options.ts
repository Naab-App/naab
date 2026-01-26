import { queryOptions } from '@tanstack/react-query';

import { GC_TIME, STALE_TIME } from '../common';
import { treatmentPlansKeys } from './keys';
import { getTreatmentPlanFn, getTreatmentPlansFn } from './requests';
import type { GetTreatmentPlansQueryParams } from './types';

export function treatmentPlansListQueryOptions(
  params?: GetTreatmentPlansQueryParams
) {
  return queryOptions({
    queryKey: treatmentPlansKeys.list(params),
    queryFn: () => getTreatmentPlansFn(params),
    staleTime: STALE_TIME.DEFAULT,
    gcTime: GC_TIME.DEFAULT
  });
}

export function treatmentPlanDetailQueryOptions(treatmentPlanId: string) {
  return queryOptions({
    queryKey: treatmentPlansKeys.detail(treatmentPlanId),
    queryFn: () => getTreatmentPlanFn(treatmentPlanId),
    staleTime: STALE_TIME.DEFAULT,
    gcTime: GC_TIME.DEFAULT
  });
}
