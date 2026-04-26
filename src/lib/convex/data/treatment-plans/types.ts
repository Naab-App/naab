import type { UnbrandConvexIds } from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

export type TreatmentPlanResponse = UnbrandConvexIds<
  FunctionReturnType<typeof api.treatmentPlans.getDetailed>
>;
export type TreatmentPlansListResponse = UnbrandConvexIds<
  FunctionReturnType<typeof api.treatmentPlans.listDetailed>
>;
export type TreatmentPlanListItem = TreatmentPlansListResponse['data'][number];

export type CreateTreatmentPlanRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.treatmentPlans.create>
>;
export type CreateTreatmentPlanResponse = UnbrandConvexIds<
  FunctionReturnType<typeof api.treatmentPlans.create>
>;
export type CreateTreatmentPlanMutationVariables =
  CreateTreatmentPlanRequest & {
    clientTempId?: string;
  };

export type UpdateTreatmentPlanRequest = Omit<
  UnbrandConvexIds<FunctionArgs<typeof api.treatmentPlans.update>>,
  'treatmentPlanId'
>;
export type UpdateTreatmentPlanResponse = UnbrandConvexIds<
  FunctionReturnType<typeof api.treatmentPlans.update>
>;
export type DeleteTreatmentPlanResponse = UnbrandConvexIds<
  FunctionReturnType<typeof api.treatmentPlans.remove>
>;

export type GetTreatmentPlansQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.treatmentPlans.listDetailed>
>;
export type TreatmentPlanSortBy = NonNullable<
  GetTreatmentPlansQueryParams['sortBy']
>;
export type TreatmentPlanSortOrder = NonNullable<
  GetTreatmentPlansQueryParams['sortOrder']
>;

export interface TreatmentPlansQueryOptions {
  enabled?: boolean;
  staleWhileRevalidate?: boolean;
}
