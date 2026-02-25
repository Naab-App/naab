import type { QueryClient } from '@tanstack/react-query';
import { savedFiltersKeys } from './keys';

export function onSettledSavedFilter(
  queryClient: QueryClient,
  feature?: string
): void {
  if (feature) {
    queryClient.invalidateQueries({
      queryKey: savedFiltersKeys.list(feature)
    });
  } else {
    queryClient.invalidateQueries({ queryKey: savedFiltersKeys.all });
  }
}
