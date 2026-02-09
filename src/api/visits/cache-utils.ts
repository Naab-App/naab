import type { QueryClient } from '@tanstack/react-query';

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

export function invalidateVisitLists(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: keys.all });
  queryClient.invalidateQueries({ queryKey: patientsKeys.all });
  queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
}

export function invalidateVisitsAndHistory(
  queryClient: QueryClient,
  patientId: string,
  visitId?: string
): void {
  onSettledVisit(queryClient, visitId);
  invalidateToothHistory(queryClient, patientId);
  invalidateVisitLists(queryClient);
}
