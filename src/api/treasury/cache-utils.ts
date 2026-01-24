import type { QueryClient } from '@tanstack/react-query';

import { treasuryKeys } from './keys';

export function invalidateTreasuryQueries(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: treasuryKeys.all });
}
