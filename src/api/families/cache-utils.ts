import type { QueryClient } from '@tanstack/react-query';
import { familiesKeys } from './keys';

export function onSettledFamily(
  queryClient: QueryClient,
  familyId?: string
): void {
  queryClient.invalidateQueries({ queryKey: familiesKeys.all });
  if (familyId) {
    queryClient.invalidateQueries({
      queryKey: familiesKeys.detail(familyId)
    });
  }
}
