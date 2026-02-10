import type { QueryClient } from '@tanstack/react-query';

import { invalidateDentistPatients } from '@/api/dashboard/cache-utils';
import { dashboardKeys } from '@/api/dashboard/keys';
import { patientsKeys } from '@/api/patients/keys';

import { keys } from './keys';

export function invalidateVisitDetail(
  queryClient: QueryClient,
  visitId: string
): void {
  queryClient.invalidateQueries({ queryKey: keys.detail(visitId) });
}

export function invalidateToothHistory(
  queryClient: QueryClient,
  patientId: string
): void {
  queryClient.invalidateQueries({
    queryKey: keys.toothHistoryByPatient(patientId)
  });
}

export function invalidateVisitRelatedDashboard(
  queryClient: QueryClient
): void {
  queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
  queryClient.invalidateQueries({
    queryKey: dashboardKeys.popularTreatments()
  });
  queryClient.invalidateQueries({
    queryKey: [...dashboardKeys.all, 'visitor-stats']
  });
  invalidateDentistPatients(queryClient);
}

export function invalidateVisitsAndHistory(
  queryClient: QueryClient,
  patientId: string,
  visitId?: string
): void {
  queryClient.invalidateQueries({ queryKey: keys.lists() });
  queryClient.invalidateQueries({ queryKey: keys.byDateRange() });
  queryClient.invalidateQueries({ queryKey: keys.byDate() });
  if (visitId) {
    invalidateVisitDetail(queryClient, visitId);
  }
  invalidateToothHistory(queryClient, patientId);
  queryClient.invalidateQueries({ queryKey: patientsKeys.lists() });
  queryClient.invalidateQueries({ queryKey: patientsKeys.summaries() });
  queryClient.invalidateQueries({ queryKey: patientsKeys.detail(patientId) });
  invalidateVisitRelatedDashboard(queryClient);
}
