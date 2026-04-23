import type { QueryClient } from '@/lib/convex/live-state';
import { treasuryKeys } from './keys';

export function invalidateTreasuryQueries(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: treasuryKeys.all });
}
