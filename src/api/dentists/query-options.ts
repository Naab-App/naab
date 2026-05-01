import {
  infiniteQueryOptions,
  queryOptions as tanstackQueryOptions
} from '@tanstack/react-query';
import { GC_TIME, STALE_TIME } from '../common/constants';
import {
  DEFAULT_INFINITE_LIMIT,
  getNextPageParam
} from '../common/infinite-query-helpers';
import { keys } from './keys';
import { functions } from './requests';
import type {
  GetDentistsQueryParams,
  GetDentistsSummaryQueryParams
} from './types';

export const queryOptions = {
  list: (params?: GetDentistsQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.list(params),
      queryFn: () => functions.getDentists(params),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    }),
  summary: (params?: GetDentistsSummaryQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.summary(params),
      queryFn: () => functions.getDentistsSummary(params),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    }),
  infiniteSummary: (search: string) =>
    infiniteQueryOptions({
      queryKey: keys.infiniteSummary(search),
      queryFn: ({ pageParam }) =>
        functions.getDentistsSummary({
          search,
          page: pageParam,
          limit: DEFAULT_INFINITE_LIMIT
        }),
      initialPageParam: 1,
      getNextPageParam
    })
};

export const dentistsListQueryOptions = queryOptions.list;
export const dentistsSummaryQueryOptions = queryOptions.summary;
export const dentistsInfiniteSummaryQueryOptions = queryOptions.infiniteSummary;
