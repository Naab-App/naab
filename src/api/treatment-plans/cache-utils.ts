import { appointmentsKeys } from '@/api/appointments/keys';
import { dashboardKeys } from '@/api/dashboard/keys';
import type { QueryClient } from '@tanstack/react-query';

import { type OptimisticContext, createCacheUtils } from '../common';
import { treatmentPlansKeys } from './keys';
import type {
  CreateTreatmentPlanRequest,
  TreatmentPlanListResponse,
  TreatmentPlanResponse,
  UpdateTreatmentPlanRequest
} from './types';

export type TreatmentPlanOptimisticContext = OptimisticContext<
  TreatmentPlanResponse,
  TreatmentPlanListResponse
>;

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

export function onSettledTreatmentPlan(
  queryClient: QueryClient,
  treatmentPlanId?: string
): void {
  cacheUtils.onSettled(queryClient, treatmentPlanId);
  queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
  queryClient.invalidateQueries({
    queryKey: dashboardKeys.popularTreatments()
  });
  // Invalidate appointments since the backend automatically creates/updates
  // appointments when procedures are created/updated with scheduledAt
  queryClient.invalidateQueries({ queryKey: appointmentsKeys.lists() });
}

export const optimisticUpdateTreatmentPlan = cacheUtils.onMutateUpdate;
export const rollbackTreatmentPlan = cacheUtils.onError;
