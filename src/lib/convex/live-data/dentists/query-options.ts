import { queryOptions as tanstackQueryOptions } from '@/lib/convex/live-state';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { keys } from './keys';
import { functions } from './requests';
import type {
  GetDentistsQueryParams,
  GetDentistsSummaryQueryParams
} from '../common/api-types';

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
    })
};

export const dentistsListQueryOptions = queryOptions.list;
export const dentistsSummaryQueryOptions = queryOptions.summary;
