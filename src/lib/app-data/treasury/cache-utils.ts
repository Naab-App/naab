import type { QueryClient } from '@/lib/react-query-compat';
import { treasuryKeys } from './keys';

export function invalidateTreasuryQueries(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: treasuryKeys.all });
}
