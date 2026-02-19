import type { QueryClient } from '@tanstack/react-query';
import { keys } from './keys';

export function invalidatePrescriptionDomain(queryClient: QueryClient) {
  queryClient.invalidateQueries({ queryKey: keys.all });
}

export function invalidatePrescriptionLists(queryClient: QueryClient) {
  queryClient.invalidateQueries({ queryKey: keys.lists() });
}

export function invalidatePrescriptionDetail(
  queryClient: QueryClient,
  prescriptionId: string
) {
  queryClient.invalidateQueries({ queryKey: keys.detail(prescriptionId) });
}
