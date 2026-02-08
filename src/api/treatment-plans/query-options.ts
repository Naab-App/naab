import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';

import { GC_TIME, STALE_TIME } from '../common';
import { keys } from './keys';
import { functions } from './requests';
import type { GetTreatmentPlansQueryParams } from './types';

export const queryOptions = {
  list: (params?: GetTreatmentPlansQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.list(params),
      queryFn: () => functions.getTreatmentPlans(params),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    }),
  detail: (treatmentPlanId: string) =>
    tanstackQueryOptions({
      queryKey: keys.detail(treatmentPlanId),
      queryFn: () => functions.getTreatmentPlan(treatmentPlanId),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    }),
  procedureStockItems: (treatmentPlanId: string, procedureId: string) =>
    tanstackQueryOptions({
      queryKey: keys.procedureStockItems(treatmentPlanId, procedureId),
      queryFn: () =>
        functions.getProcedureStockItems(treatmentPlanId, procedureId),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    })
};

export const treatmentPlansListQueryOptions = queryOptions.list;
export const treatmentPlanDetailQueryOptions = queryOptions.detail;
export const procedureStockItemsQueryOptions = queryOptions.procedureStockItems;
