import type { QueryClient } from '@tanstack/react-query';

import { dashboardKeys } from '@/api/dashboard/keys';

import { createCacheUtils, type OptimisticContext } from '../common';
import { treatmentPlansKeys } from './keys';
import type {
  TreatmentPlanListResponse,
  TreatmentPlanResponse,
  CreateTreatmentPlanRequest,
  UpdateTreatmentPlanRequest
} from './types';

export type TreatmentPlanOptimisticContext = OptimisticContext<TreatmentPlanResponse, TreatmentPlanListResponse>;

type TreatmentPlanListItem = TreatmentPlanListResponse['data'][number];

const cacheUtils = createCacheUtils<
  TreatmentPlanResponse,
  TreatmentPlanListResponse,
  CreateTreatmentPlanRequest,
  UpdateTreatmentPlanRequest,
  TreatmentPlanListItem
>({
  keys: {
    all: treatmentPlansKeys.all,
    lists: treatmentPlansKeys.lists,
    detail: treatmentPlansKeys.detail
  }
});

export const onMutateCreateTreatmentPlan = cacheUtils.onMutateCreate;
export const onMutateUpdateTreatmentPlan = cacheUtils.onMutateUpdate;
export const onMutateDeleteTreatmentPlan = cacheUtils.onMutateDelete;
export const onMutateProcedureAction = cacheUtils.onMutateDelete;
export const onErrorTreatmentPlan = cacheUtils.onError;

export function onSettledTreatmentPlan(queryClient: QueryClient, treatmentPlanId?: string): void {
  cacheUtils.onSettled(queryClient, treatmentPlanId);
  queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
  queryClient.invalidateQueries({ queryKey: dashboardKeys.popularTreatments() });
}

// Convenience aliases for consistency with other cache-utils
export const optimisticUpdateTreatmentPlan = cacheUtils.onMutateUpdate;
export const rollbackTreatmentPlan = cacheUtils.onError;
