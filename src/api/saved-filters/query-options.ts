import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { savedFiltersKeys as keys } from './keys';
import { functions } from './requests';

export const queryOptions = {
  list: (feature: string) =>
    tanstackQueryOptions({
      queryKey: keys.list(feature),
      queryFn: () => functions.getSavedFilters({ feature }),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    })
};

export const savedFiltersListQueryOptions = queryOptions.list;
