import { queryOptions } from '@tanstack/react-query';

import { GC_TIME, STALE_TIME } from '../common';
import { permissionsKeys } from './keys';
import { getMyPermissionsFn } from './requests';

interface PermissionsQueryOptionsParams {
  enabled?: boolean;
  organizationId?: string | null;
  userId?: string | null;
}

export function myPermissionsQueryOptions(
  params?: PermissionsQueryOptionsParams
) {
  return queryOptions({
    queryKey: permissionsKeys.my({
      organizationId: params?.organizationId,
      userId: params?.userId
    }),
    queryFn: getMyPermissionsFn,
    staleTime: STALE_TIME.DEFAULT,
    gcTime: GC_TIME.DEFAULT,
    enabled: params?.enabled ?? true,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    refetchOnReconnect: false
  });
}
