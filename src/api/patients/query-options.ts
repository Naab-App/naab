import { queryOptions } from '@tanstack/react-query';

import { patientsKeys } from './keys';
import {
  getPatientAppointmentsFn,
  getPatientDentistsFn,
  getPatientFn,
  getPatientsFn,
  getPatientsSummaryFn
} from './requests';
import type {
  GetPatientAppointmentsQueryParams,
  GetPatientsQueryParams,
  GetPatientsSummaryQueryParams
} from './types';

export function patientsListQueryOptions(params?: GetPatientsQueryParams) {
  return queryOptions({
    queryKey: patientsKeys.list(params),
    queryFn: () => getPatientsFn(params)
  });
}

export function patientsSummaryQueryOptions(
  params?: GetPatientsSummaryQueryParams
) {
  return queryOptions({
    queryKey: patientsKeys.summary(params),
    queryFn: () => getPatientsSummaryFn(params)
  });
}

export function patientDetailQueryOptions(patientId: string) {
  return queryOptions({
    queryKey: patientsKeys.detail(patientId),
    queryFn: () => getPatientFn(patientId)
  });
}

export function patientDentistsQueryOptions(patientId: string) {
  return queryOptions({
    queryKey: patientsKeys.patientDentists(patientId),
    queryFn: () => getPatientDentistsFn(patientId)
  });
}

export function patientAppointmentsQueryOptions(
  patientId: string,
  params?: GetPatientAppointmentsQueryParams
) {
  return queryOptions({
    queryKey: patientsKeys.appointmentList(patientId, params),
    queryFn: () => getPatientAppointmentsFn(patientId, params)
  });
}
