import { queryOptions as tanstackQueryOptions } from '@/lib/react-query-compat';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { keys } from './keys';
import { functions } from './requests';

export const queryOptions = {
  config: () =>
    tanstackQueryOptions({
      queryKey: keys.config,
      queryFn: functions.getUploadConfig,
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG
    })
};

export const uploadsConfigQueryOptions = queryOptions.config;
