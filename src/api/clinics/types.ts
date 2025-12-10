import type { paths } from '@/@types/generated/api';
import type { UseQueryOptions } from '@tanstack/react-query';

export type ClinicResponse =
  paths['/api/v1/clinics/{id}']['get']['responses']['200']['content']['application/json'];

export type ClinicListResponse =
  paths['/api/v1/clinics']['get']['responses']['200']['content']['application/json'];

export type CreateClinicRequest = NonNullable<
  paths['/api/v1/clinics']['post']['requestBody']
>['content']['application/json'];
export type CreateClinicResponse =
  paths['/api/v1/clinics']['post']['responses']['201']['content']['application/json'];

export type UpdateClinicRequest = NonNullable<
  paths['/api/v1/clinics/{id}']['put']['requestBody']
>['content']['application/json'];
export type UpdateClinicResponse =
  paths['/api/v1/clinics/{id}']['put']['responses']['200']['content']['application/json'];

export type SwitchClinicRequest = NonNullable<
  paths['/api/v1/clinics/switch']['post']['requestBody']
>['content']['application/json'];
export type SwitchClinicResponse =
  paths['/api/v1/clinics/switch']['post']['responses']['200']['content']['application/json'];

export type GetActiveClinicResponse =
  paths['/api/v1/clinics/active']['get']['responses']['200']['content']['application/json'];

export type GetClinicsQueryParams =
  paths['/api/v1/clinics']['get']['parameters']['query'];

export type ClinicsQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;
