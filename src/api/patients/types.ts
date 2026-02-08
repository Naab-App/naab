import type { paths } from '@/@types/generated/api';
import type {
  AppointmentListResponse as SharedAppointmentListResponse,
  AppointmentResponse as SharedAppointmentResponse
} from '@/api/appointments/types';
import type { UseQueryOptions } from '@tanstack/react-query';

export type PatientDashboardStatus =
  | 'active'
  | 'followUp'
  | 'completed'
  | 'inactive';

type PatientBaseResponse =
  paths['/api/v1/patients/{patientId}']['get']['responses']['200']['content']['application/json'] & {
    isActive: boolean;
    status?: PatientDashboardStatus;
    lastVisitAt?: string | null;
  };

type RawPatientListResponse =
  paths['/api/v1/patients']['get']['responses']['200']['content']['application/json'];

export type PatientListResponse = Omit<RawPatientListResponse, 'data'> & {
  data: PatientBaseResponse[];
};

export type PatientSummaryListResponse =
  paths['/api/v1/patients/summary']['get']['responses']['200']['content']['application/json'];

export type PatientResponse = PatientBaseResponse;

export type PatientDentistsResponse =
  paths['/api/v1/patients/{patientId}/dentists']['get']['responses']['200']['content']['application/json'];

export type CreatePatientRequest = NonNullable<
  paths['/api/v1/patients']['post']['requestBody']
>['content']['application/json'];
export type CreatePatientResponse = PatientBaseResponse;

type UpdatePatientRequestBase = NonNullable<
  paths['/api/v1/patients/{patientId}']['patch']['requestBody']
>['content']['application/json'];

export type UpdatePatientRequest = UpdatePatientRequestBase & {
  isActive?: boolean;
};
export type UpdatePatientResponse = PatientBaseResponse;
export type RestorePatientResponse = PatientBaseResponse;

export type PatientAppointmentsResponse = SharedAppointmentListResponse;

export type CreatePatientAppointmentRequest = NonNullable<
  paths['/api/v1/appointments']['post']['requestBody']
>['content']['application/json'];
export type CreatePatientAppointmentResponse = SharedAppointmentResponse;

export type UpdatePatientAppointmentRequest = NonNullable<
  paths['/api/v1/appointments/{appointmentId}']['patch']['requestBody']
>['content']['application/json'];
export type UpdatePatientAppointmentResponse = SharedAppointmentResponse;

export type PatientSortBy =
  | 'createdAt'
  | 'firstName'
  | 'lastName'
  | 'phone'
  | 'totalPaid'
  | 'totalUnpaid'
  | 'status'
  | 'lastVisitAt';

export type GetPatientsQueryParams = Omit<
  NonNullable<paths['/api/v1/patients']['get']['parameters']['query']>,
  'sortBy' | 'sortOrder'
> & {
  isActive?: boolean;
  status?: PatientDashboardStatus;
  mustInclude?: string;
  sortBy?: PatientSortBy;
  sortOrder?: 'asc' | 'desc';
};

export type GetPatientsSummaryQueryParams =
  paths['/api/v1/patients/summary']['get']['parameters']['query'];

export type GetPatientAppointmentsQueryParams =
  paths['/api/v1/appointments']['get']['parameters']['query'];

export type PatientsQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;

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
  treatments: ToothHistoryTreatmentItem[];
}

export interface ToothHistoryTreatmentItem {
  id: string;
  name: string;
  code: string | null;
  color: string;
  isActive: boolean;
}

export interface ToothHistoryResponse {
  data: ToothHistoryItem[];
}

export interface GetToothHistoryQueryParams {
  toothNumber?: number;
}
