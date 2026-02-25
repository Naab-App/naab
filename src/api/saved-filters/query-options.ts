import { queryOptions } from '@tanstack/react-query';
import { savedFiltersKeys } from './keys';
import { functions } from './requests';

export function savedFiltersListQueryOptions(feature: string) {
  return queryOptions({
    queryKey: savedFiltersKeys.list(feature),
    queryFn: () => functions.getSavedFilters({ feature }),
    enabled: !!feature
  });
}
