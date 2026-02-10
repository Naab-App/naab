import type { QueryClient } from '@tanstack/react-query';

import { patientsKeys } from '@/api/patients/keys';

import { allergiesKeys } from './keys';

export function onSettledAllergy(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: allergiesKeys.all });
}

export function onSettledPatientAllergy(
  queryClient: QueryClient,
  patientId?: string
): void {
  queryClient.invalidateQueries({ queryKey: allergiesKeys.patientAllergies() });
  if (patientId) {
    queryClient.invalidateQueries({
      queryKey: patientsKeys.detail(patientId)
    });
  }
}
