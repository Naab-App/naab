import type { paths } from '@/@types/generated/api';
import type { UseQueryOptions } from '@tanstack/react-query';

export type AppointmentReadOnlyReason =
  | 'DENTIST_ARCHIVED'
  | 'PATIENT_ARCHIVED';

type RawAppointmentResponse =
  paths['/api/v1/appointments/{appointmentId}']['get']['responses']['200']['content']['application/json'];

export type AppointmentResponse = RawAppointmentResponse & {
  isReadOnly?: boolean;
  readOnlyReasons?: AppointmentReadOnlyReason[];
  visitId?: string | null;
};

type RawAppointmentListResponse =
  paths['/api/v1/appointments']['get']['responses']['200']['content']['application/json'];

export type AppointmentListResponse = Omit<RawAppointmentListResponse, 'data'> & {
  data: AppointmentResponse[];
};

export type CreateAppointmentRequest = NonNullable<
  paths['/api/v1/appointments']['post']['requestBody']
>['content']['application/json'];
export type CreateAppointmentResponse =
  AppointmentResponse;

export type UpdateAppointmentRequest = NonNullable<
  paths['/api/v1/appointments/{appointmentId}']['patch']['requestBody']
>['content']['application/json'];
export type UpdateAppointmentResponse =
  AppointmentResponse;

export type GetAppointmentsQueryParams =
  paths['/api/v1/appointments']['get']['parameters']['query'];

export type AppointmentsQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;

export type CheckConflictRequest = {
  patientId: string;
  dentistId?: string;
  startTime: string;
  endTime: string;
  excludeAppointmentId?: string;
};

export type CheckConflictResponse = {
  hasConflict: boolean;
};
