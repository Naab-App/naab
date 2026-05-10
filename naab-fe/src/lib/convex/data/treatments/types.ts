import type { UnbrandConvexIds } from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

export type TreatmentResponse = FunctionReturnType<typeof api.treatments.get>;

export type TreatmentListResponse = FunctionReturnType<
  typeof api.treatments.listPage
>;
export type TreatmentListItem = TreatmentListResponse['data'][number];

export type TreatmentFullListResponse = FunctionReturnType<
  typeof api.treatments.list
>;
export type TreatmentFullListItem = TreatmentFullListResponse[number];

export type TreatmentSummaryListResponse = FunctionReturnType<
  typeof api.treatments.summary
>;
export type TreatmentSummaryItem = TreatmentSummaryListResponse['data'][number];

export type CreateTreatmentRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.treatments.create>
>;
export type CreateTreatmentResponse = FunctionReturnType<
  typeof api.treatments.create
>;

export type UpdateTreatmentRequest = Omit<
  UnbrandConvexIds<FunctionArgs<typeof api.treatments.update>>,
  'treatmentId'
>;
export type UpdateTreatmentResponse = FunctionReturnType<
  typeof api.treatments.update
>;

export type GetTreatmentsQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.treatments.listPage>
>;
export type GetTreatmentListQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.treatments.list>
>;
export type GetTreatmentsSummaryQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.treatments.summary>
>;

export type TreatmentSortBy = NonNullable<GetTreatmentsQueryParams['sortBy']>;

export interface TreatmentsQueryOptions {
  enabled?: boolean;
  staleWhileRevalidate?: boolean;
}
