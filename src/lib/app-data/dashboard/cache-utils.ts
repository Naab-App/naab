import type { QueryClient } from '@/lib/react-query-compat';
import { dashboardKeys } from './keys';

export interface InvalidateSalesRelatedStatsOptions {
  invalidateCashFlow?: boolean;
}

export function invalidateSalesRelatedStats(
  queryClient: QueryClient,
  options?: InvalidateSalesRelatedStatsOptions
): void {
  queryClient.invalidateQueries({ queryKey: dashboardKeys.init() });
  queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
  queryClient.invalidateQueries({ queryKey: dashboardKeys.salesStats() });
  if (options?.invalidateCashFlow !== false) {
    queryClient.invalidateQueries({
      queryKey: [...dashboardKeys.all, 'cash-flow']
    });
  }
}
