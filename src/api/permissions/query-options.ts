import { queryOptions } from '@tanstack/react-query';

import { GC_TIME, STALE_TIME } from '../common';
import { permissionsKeys } from './keys';
import {
  getGroupedPermissionsFn,
  getMemberPermissionsFn,
  getMyPermissionsFn
} from './requests';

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

export function groupedPermissionsQueryOptions() {
  return queryOptions({
    queryKey: permissionsKeys.grouped(),
    queryFn: getGroupedPermissionsFn,
    staleTime: STALE_TIME.LONG,
    gcTime: GC_TIME.DEFAULT
  });
}

export function memberPermissionsQueryOptions(memberId: string) {
  return queryOptions({
    queryKey: permissionsKeys.member(memberId),
    queryFn: () => getMemberPermissionsFn(memberId),
    staleTime: STALE_TIME.DEFAULT,
    gcTime: GC_TIME.DEFAULT,
    enabled: !!memberId
  });
}
