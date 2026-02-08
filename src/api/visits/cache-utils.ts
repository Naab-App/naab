import type { QueryClient } from '@tanstack/react-query';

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

export function invalidateVisitsAndHistory(
  queryClient: QueryClient,
  patientId: string,
  visitId?: string
): void {
  onSettledVisit(queryClient, visitId);
  invalidateToothHistory(queryClient, patientId);
}
