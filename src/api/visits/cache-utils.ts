import type { QueryClient } from '@tanstack/react-query';

import { appointmentsKeys } from '@/api/appointments/keys';
import { dashboardKeys } from '@/api/dashboard/keys';
import { patientsKeys } from '@/api/patients/keys';

import { keys } from './keys';

export function onSettledVisit(queryClient: QueryClient, visitId?: string): void {
  queryClient.invalidateQueries({ queryKey: keys.all });
  if (visitId) {
    queryClient.invalidateQueries({ queryKey: keys.detail(visitId) });
  }
}

export function invalidateToothHistory(queryClient: QueryClient, patientId: string): void {
  queryClient.invalidateQueries({ queryKey: keys.toothHistoryByPatient(patientId) });
}

export function invalidateAppointments(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: appointmentsKeys.all });
  queryClient.invalidateQueries({ queryKey: patientsKeys.appointments() });
  queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
}

export function invalidateVisitsAndHistory(
  queryClient: QueryClient,
  patientId: string,
  visitId?: string
): void {
  onSettledVisit(queryClient, visitId);
  invalidateToothHistory(queryClient, patientId);
  invalidateAppointments(queryClient);
}
