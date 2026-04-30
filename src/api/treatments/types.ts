import type { paths } from '@/@types/generated/api';
import type { UseQueryOptions } from '@tanstack/react-query';

export type TreatmentListResponse =
  paths['/api/v1/treatments']['get']['responses']['200']['content']['application/json'];

export type TreatmentSummaryListResponse =
  paths['/api/v1/treatments/summary']['get']['responses']['200']['content']['application/json'];

export type TreatmentResponse =
  paths['/api/v1/treatments/{treatmentId}']['get']['responses']['200']['content']['application/json'];

export type CreateTreatmentRequest = NonNullable<
  paths['/api/v1/treatments']['post']['requestBody']
>['content']['application/json'];
export type CreateTreatmentResponse =
  paths['/api/v1/treatments']['post']['responses']['201']['content']['application/json'];

export type UpdateTreatmentRequest = NonNullable<
  paths['/api/v1/treatments/{treatmentId}']['patch']['requestBody']
>['content']['application/json'];
export type UpdateTreatmentResponse =
  paths['/api/v1/treatments/{treatmentId}']['patch']['responses']['200']['content']['application/json'];

export type TreatmentSortBy =
  | 'name'
  | 'code'
  | 'isActive'
  | 'price'
  | 'color'
  | 'sortOrder'
  | 'createdAt'
  | 'updatedAt';

export type GetTreatmentsQueryParams = Omit<
  NonNullable<paths['/api/v1/treatments']['get']['parameters']['query']>,
  'isActive' | 'sortBy' | 'sortOrder'
> & {
  isActive?: boolean;
  search?: string;
  filter?: string;
  sortBy?: TreatmentSortBy;
  sortOrder?: 'asc' | 'desc';
};

export type GetTreatmentsSummaryQueryParams =
  paths['/api/v1/treatments/summary']['get']['parameters']['query'];

export type TreatmentsQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;
