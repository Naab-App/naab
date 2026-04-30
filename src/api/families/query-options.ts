import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { familiesKeys } from './keys';
import { functions } from './requests';
import type { GetFamiliesQueryParams } from './types';

export const queryOptions = {
  list: (params?: GetFamiliesQueryParams) =>
    tanstackQueryOptions({
      queryKey: familiesKeys.list(params),
      queryFn: () => functions.getFamilies(params),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    }),
  detail: (familyId: string) =>
    tanstackQueryOptions({
      queryKey: familiesKeys.detail(familyId),
      queryFn: () => functions.getFamily(familyId),
      enabled: !!familyId,
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    })
};

export const familiesListQueryOptions = queryOptions.list;
export const familyDetailQueryOptions = queryOptions.detail;
