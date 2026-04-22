import { queryOptions as tanstackQueryOptions } from '@/lib/react-query-compat';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { keys } from './keys';
import { functions } from './requests';

interface PermissionsQueryOptionsParams {
  enabled?: boolean;
  organizationId?: string | null;
  userId?: string | null;
}

export const queryOptions = {
  my: (params?: PermissionsQueryOptionsParams) =>
    tanstackQueryOptions({
      queryKey: keys.my({
        organizationId: params?.organizationId,
        userId: params?.userId
      }),
      queryFn: functions.getMyPermissions,
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT,
      enabled: params?.enabled ?? true,
      refetchOnWindowFocus: false,
      refetchOnMount: false,
      refetchOnReconnect: false
    }),
  grouped: () =>
    tanstackQueryOptions({
      queryKey: keys.grouped(),
      queryFn: functions.getGroupedPermissions,
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.DEFAULT
    }),
  member: (memberId: string) =>
    tanstackQueryOptions({
      queryKey: keys.member(memberId),
      queryFn: () => functions.getMemberPermissions(memberId),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT,
      enabled: !!memberId
    })
};

export const myPermissionsQueryOptions = queryOptions.my;
export const groupedPermissionsQueryOptions = queryOptions.grouped;
export const memberPermissionsQueryOptions = queryOptions.member;
