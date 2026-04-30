import type { paths } from '@/@types/generated/api';
import type { UseQueryOptions } from '@tanstack/react-query';

export type TreatmentPlansListResponse =
  paths['/api/v1/treatment-plans']['get']['responses']['200']['content']['application/json'];

export type TreatmentPlanResponse =
  paths['/api/v1/treatment-plans/{treatmentPlanId}']['get']['responses']['200']['content']['application/json'];

export type TreatmentPlanListItem = TreatmentPlansListResponse['data'][number];

export type CreateTreatmentPlanRequest = NonNullable<
  paths['/api/v1/treatment-plans']['post']['requestBody']
>['content']['application/json'];

export type CreateTreatmentPlanResponse =
  paths['/api/v1/treatment-plans']['post']['responses']['201']['content']['application/json'];

export type UpdateTreatmentPlanRequest = NonNullable<
  paths['/api/v1/treatment-plans/{treatmentPlanId}']['patch']['requestBody']
>['content']['application/json'];

export type UpdateTreatmentPlanResponse =
  paths['/api/v1/treatment-plans/{treatmentPlanId}']['patch']['responses']['200']['content']['application/json'];

export type TreatmentPlanSortBy = 'createdAt' | 'title';

export type GetTreatmentPlansQueryParams = Omit<
  NonNullable<paths['/api/v1/treatment-plans']['get']['parameters']['query']>,
  'sortBy' | 'sortOrder'
> & {
  sortBy?: TreatmentPlanSortBy;
  sortOrder?: 'asc' | 'desc';
};

export type TreatmentPlansQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;
