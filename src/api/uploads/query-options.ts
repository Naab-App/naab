import { queryOptions } from '@tanstack/react-query';

import { GC_TIME, STALE_TIME } from '../common';
import { uploadsKeys } from './keys';
import { getUploadConfigFn } from './requests';

export function uploadConfigQueryOptions() {
  return queryOptions({
    queryKey: uploadsKeys.config(),
    queryFn: getUploadConfigFn,
    staleTime: STALE_TIME.STATIC,
    gcTime: GC_TIME.LONG
  });
}
