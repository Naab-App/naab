import type { paths } from '@/@types/generated/api';
import type { UseQueryOptions } from '@tanstack/react-query';

export type PatientListResponse =
  paths['/api/v1/patients']['get']['responses']['200']['content']['application/json'];

export type PatientSummaryListResponse =
  paths['/api/v1/patients/summary']['get']['responses']['200']['content']['application/json'];

export type PatientResponse =
  paths['/api/v1/patients/{patientId}']['get']['responses']['200']['content']['application/json'];

export type PatientDentistsResponse =
  paths['/api/v1/patients/{patientId}/dentists']['get']['responses']['200']['content']['application/json'];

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

export type PatientAppointmentsResponse =
  paths['/api/v1/appointments']['get']['responses']['200']['content']['application/json'];

export type CreatePatientAppointmentRequest = NonNullable<
  paths['/api/v1/appointments']['post']['requestBody']
>['content']['application/json'];
export type CreatePatientAppointmentResponse =
  paths['/api/v1/appointments']['post']['responses']['201']['content']['application/json'];

export type UpdatePatientAppointmentRequest = NonNullable<
  paths['/api/v1/appointments/{appointmentId}']['patch']['requestBody']
>['content']['application/json'];
export type UpdatePatientAppointmentResponse =
  paths['/api/v1/appointments/{appointmentId}']['patch']['responses']['200']['content']['application/json'];

export type GetPatientsQueryParams =
  paths['/api/v1/patients']['get']['parameters']['query'];

export type GetPatientsSummaryQueryParams =
  paths['/api/v1/patients/summary']['get']['parameters']['query'];

export type GetPatientAppointmentsQueryParams =
  paths['/api/v1/appointments']['get']['parameters']['query'];

export type PatientsQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;

// Tooth History types
export interface ToothHistoryItem {
  toothNumber: number;
  status: 'healthy' | 'warning' | 'danger';
  comment: string | null;
  procedureName: string;
  procedureId: string;
  treatmentPlanId: string;
  treatmentPlanTitle: string;
  scheduledAt: string | null;
  completedAt: string | null;
  createdAt: string;
}

export interface ToothHistoryResponse {
  data: ToothHistoryItem[];
}

export interface GetToothHistoryQueryParams {
  toothNumber?: number;
}
