import { queryOptions } from '@tanstack/react-query';

import { patientsKeys } from './keys';
import { getPatientDoctorsFn, getPatientFn, getPatientsFn } from './requests';
import type { GetPatientsQueryParams } from './types';

export function patientsListQueryOptions(params?: GetPatientsQueryParams) {
  return queryOptions({
    queryKey: patientsKeys.list(params),
    queryFn: () => getPatientsFn(params)
  });
}

export function patientDetailQueryOptions(patientId: string) {
  return queryOptions({
    queryKey: patientsKeys.detail(patientId),
    queryFn: () => getPatientFn(patientId)
  });
}

export function patientDoctorsQueryOptions(patientId: string) {
  return queryOptions({
    queryKey: patientsKeys.patientDoctors(patientId),
    queryFn: () => getPatientDoctorsFn(patientId)
  });
}
