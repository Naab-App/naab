import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';

import { keys } from './keys';
import { functions } from './requests';
import type {
  GetPatientAppointmentsQueryParams,
  GetPatientsQueryParams,
  GetPatientsSummaryQueryParams,
  GetToothHistoryQueryParams
} from './types';

export const queryOptions = {
  list: (params?: GetPatientsQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.list(params),
      queryFn: () => functions.getPatients(params)
    }),
  summary: (params?: GetPatientsSummaryQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.summary(params),
      queryFn: () => functions.getPatientsSummary(params)
    }),
  detail: (patientId: string) =>
    tanstackQueryOptions({
      queryKey: keys.detail(patientId),
      queryFn: () => functions.getPatient(patientId)
    }),
  dentists: (patientId: string) =>
    tanstackQueryOptions({
      queryKey: keys.patientDentists(patientId),
      queryFn: () => functions.getPatientDentists(patientId)
    }),
  appointments: (patientId: string, params?: GetPatientAppointmentsQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.appointmentList(patientId, params),
      queryFn: () => functions.getPatientAppointments(patientId, params)
    }),
  toothHistory: (patientId: string, params?: GetToothHistoryQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.patientToothHistory(patientId, params),
      queryFn: () => functions.getToothHistory(patientId, params)
    })
};

export const patientsListQueryOptions = queryOptions.list;
export const patientsSummaryQueryOptions = queryOptions.summary;
export const patientDetailQueryOptions = queryOptions.detail;
export const patientDentistsQueryOptions = queryOptions.dentists;
export const patientAppointmentsQueryOptions = queryOptions.appointments;
export const toothHistoryQueryOptions = queryOptions.toothHistory;
