import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { keys } from './keys';
import { functions } from './requests';
import type { GetExportJobsQueryParams } from './types';

export const queryOptions = {
  list: (params?: GetExportJobsQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.list(params),
      queryFn: () => functions.getExports(params),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    }),
  detail: (exportId: string) =>
    tanstackQueryOptions({
      queryKey: keys.detail(exportId),
      queryFn: () => functions.getExport(exportId),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT,
      enabled: !!exportId
    })
};

export const exportsListQueryOptions = queryOptions.list;
export const exportDetailQueryOptions = queryOptions.detail;
