import type { paths } from '@/@types/generated/api';
import type { UseQueryOptions } from '@tanstack/react-query';

export type PatientListResponse =
  paths['/api/v1/patients']['get']['responses']['200']['content']['application/json'];

export type PatientSummaryListResponse =
  paths['/api/v1/patients/summary']['get']['responses']['200']['content']['application/json'];

export type PatientResponse =
  paths['/api/v1/patients/{patientId}']['get']['responses']['200']['content']['application/json'];

export type CreatePatientRequest = NonNullable<
  paths['/api/v1/patients']['post']['requestBody']
>['content']['application/json'];
export type CreatePatientResponse =
  paths['/api/v1/patients']['post']['responses']['201']['content']['application/json'];

export type UpdatePatientRequest = NonNullable<
  paths['/api/v1/patients/{patientId}']['patch']['requestBody']
>['content']['application/json'];
export type UpdatePatientResponse =
  paths['/api/v1/patients/{patientId}']['patch']['responses']['200']['content']['application/json'];

export type GetPatientsQueryParams =
  paths['/api/v1/patients']['get']['parameters']['query'];

export type GetPatientsSummaryQueryParams =
  paths['/api/v1/patients/summary']['get']['parameters']['query'];

export type PatientsQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;


