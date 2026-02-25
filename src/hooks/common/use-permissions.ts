import { useMemo, useRef } from 'react';
import { api } from '@/api';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Permission } from '@/constants/core/permissions';
import {
  hasAllPermission,
  hasAnyPermission,
  hasPermission
} from '@/utils/core/permission-evaluator';

type PermissionsResponse = Awaited<
  ReturnType<typeof api.permissions.functions.getMyPermissions>
>;

export function usePermissions() {
  const lastKnownPermissionsRef = useRef<{
    identity: string;
    data: PermissionsResponse;
  } | null>(null);
  const queryClient = useQueryClient();

  const sessionQuery = useQuery(api.auth.queryOptions.session());
  const sessionPayload = sessionQuery.data as
    | Awaited<ReturnType<typeof api.auth.functions.getSession>>
    | undefined;
  const sessionData = sessionPayload?.data?.session as
    | { activeOrganizationId?: string | null }
    | undefined;
  const activeOrganizationId = sessionData?.activeOrganizationId ?? null;
  const userId = sessionPayload?.data?.user?.id ?? null;
  const isIdentityReady = !!userId && !!activeOrganizationId;
  const sessionIdentity =
    isIdentityReady && activeOrganizationId && userId
      ? `${activeOrganizationId}:${userId}`
      : null;

  const permissionsQuery = useQuery({
    ...api.permissions.queryOptions.my({
      enabled: isIdentityReady,
      organizationId: activeOrganizationId,
      userId
    })
  });

  const isPermissionsFetching =
    permissionsQuery.isFetching || permissionsQuery.isPending;

  if (sessionIdentity && permissionsQuery.data) {
    lastKnownPermissionsRef.current = {
      identity: sessionIdentity,
      data: permissionsQuery.data
    };
  }

  const cachedPermissionsData =
    isIdentityReady && activeOrganizationId && userId
      ? (queryClient.getQueryData(
          api.permissions.keys.my({
            organizationId: activeOrganizationId,
            userId
          })
        ) as PermissionsResponse | undefined)
      : undefined;

  const sameIdentityFallback =
    isPermissionsFetching &&
    sessionIdentity &&
    lastKnownPermissionsRef.current?.identity === sessionIdentity
      ? lastKnownPermissionsRef.current.data
      : null;

  const permissionsData = isIdentityReady
    ? (permissionsQuery.data ?? cachedPermissionsData ?? sameIdentityFallback)
    : null;

  const canUsePermissions = !!permissionsData;
  const isOwner = canUsePermissions
    ? (permissionsData?.isOwner ?? false)
    : false;
  const role = canUsePermissions ? (permissionsData?.role ?? '') : '';
  const dentistId = canUsePermissions
    ? ((permissionsData as { dentistId?: string | null })?.dentistId ?? null)
    : null;
  const isDentist = dentistId !== null;
  const commissionRate = canUsePermissions
    ? ((permissionsData as { commissionRate?: number })?.commissionRate ?? 0)
    : 0;
  const permissionsSet = useMemo(() => {
    if (!canUsePermissions) {
      return new Set<string>();
    }
    const permissions = Array.isArray(permissionsData?.permissions)
      ? permissionsData.permissions
      : [];

    return new Set(permissions);
  }, [canUsePermissions, permissionsData?.permissions]);

  const can = (permission: string): boolean => {
    return hasPermission(permissionsData, permission as Permission);
  };
  const canAny = (permissions: string[]): boolean => {
    return hasAnyPermission(permissionsData, permissions as Permission[]);
  };
  const canAll = (permissions: string[]): boolean => {
    return hasAllPermission(permissionsData, permissions as Permission[]);
  };
  const isPermissionsReady = isIdentityReady && !!permissionsData;

  return {
    permissionsData,
    permissions: permissionsSet,
    role,
    isOwner,
    dentistId,
    isDentist,
    commissionRate,
    hasPermission: can,
    hasAnyPermission: canAny,
    hasAllPermissions: canAll,
    isPermissionsReady
  };
}
