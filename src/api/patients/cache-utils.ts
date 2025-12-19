import type { QueryClient } from '@tanstack/react-query';

import { patientsKeys } from './keys';
import type { PatientResponse, UpdatePatientRequest } from './types';

export interface PatientOptimisticContext {
  previousPatient: PatientResponse | undefined;
}

export async function optimisticUpdatePatient(
  queryClient: QueryClient,
  patientId: string,
  updates: Partial<UpdatePatientRequest>
): Promise<PatientOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: patientsKeys.detail(patientId) });

  const previousPatient = queryClient.getQueryData<PatientResponse>(
    patientsKeys.detail(patientId)
  );

  queryClient.setQueryData<PatientResponse>(
    patientsKeys.detail(patientId),
    (old) => (old ? { ...old, ...updates } : old)
  );

  return { previousPatient };
}

export function rollbackPatient(
  queryClient: QueryClient,
  patientId: string,
  context: PatientOptimisticContext | undefined
): void {
  if (context?.previousPatient) {
    queryClient.setQueryData(
      patientsKeys.detail(patientId),
      context.previousPatient
    );
  }
}

