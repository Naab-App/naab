import type { paths } from '@/@types/generated/api';
import type { UseQueryOptions } from '@tanstack/react-query';

export type DentistListResponse =
  paths['/api/v1/dentists']['get']['responses']['200']['content']['application/json'];

export type DentistSummaryListResponse =
  paths['/api/v1/dentists/summary']['get']['responses']['200']['content']['application/json'];

export type DentistResponse =
  paths['/api/v1/dentists/{dentistId}']['get']['responses']['200']['content']['application/json'];

export type DentistScheduleResponse =
  paths['/api/v1/dentists/{dentistId}/schedule']['get']['responses']['200']['content']['application/json'];

export type CreateDentistRequest = NonNullable<
  paths['/api/v1/dentists']['post']['requestBody']
>['content']['application/json'];
export type CreateDentistResponse =
  paths['/api/v1/dentists']['post']['responses']['201']['content']['application/json'];

export type UpdateDentistRequest = NonNullable<
  paths['/api/v1/dentists/{dentistId}']['patch']['requestBody']
>['content']['application/json'];
export type UpdateDentistResponse =
  paths['/api/v1/dentists/{dentistId}']['patch']['responses']['200']['content']['application/json'];

export type RestoreDentistResponse = DentistResponse;

export type GetDentistsQueryParams =
  paths['/api/v1/dentists']['get']['parameters']['query'] & {
    mustInclude?: string;
  };

export type GetDentistsSummaryQueryParams =
  paths['/api/v1/dentists/summary']['get']['parameters']['query'];

export type GetDentistScheduleQueryParams =
  paths['/api/v1/dentists/{dentistId}/schedule']['get']['parameters']['query'];

export type DentistsQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;

export type EligibleMembersResponse =
  paths['/api/v1/dentists/eligible-members']['get']['responses']['200']['content']['application/json'];

export type PromoteMemberRequest = NonNullable<
  paths['/api/v1/dentists/promote-member']['post']['requestBody']
>['content']['application/json'];

export type PromoteMemberResponse =
  paths['/api/v1/dentists/promote-member']['post']['responses']['201']['content']['application/json'];
