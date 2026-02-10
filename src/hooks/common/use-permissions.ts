import { useMemo, useRef } from 'react';

import { useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/api';

const OWNER_WILDCARD = '*';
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
  const cachedSessionPayload = queryClient.getQueryData(
    api.auth.keys.getSession
  ) as Awaited<ReturnType<typeof api.auth.functions.getSession>> | undefined;
  const sessionPayload = (sessionQuery.data ?? cachedSessionPayload) as
    | Awaited<ReturnType<typeof api.auth.functions.getSession>>
    | undefined;
  const sessionData = sessionPayload?.data?.session as
    | { activeOrganizationId?: string | null }
    | undefined;
  const activeOrganizationId = sessionData?.activeOrganizationId ?? null;
  const userId = sessionPayload?.data?.user?.id ?? null;
  const isReady = !!userId && !!activeOrganizationId;
  const sessionIdentity =
    isReady && activeOrganizationId && userId
      ? `${activeOrganizationId}:${userId}`
      : null;
  const isSessionOrPermissionsFetching =
    sessionQuery.isFetching || sessionQuery.isPending;

  const permissionsQuery = useQuery({
    ...api.permissions.queryOptions.my({
      enabled: isReady,
      organizationId: activeOrganizationId,
      userId
    }),
    placeholderData: (previousData) => previousData
  });

  const isPermissionsFetching =
    permissionsQuery.isFetching || permissionsQuery.isPending;

  if (sessionIdentity && permissionsQuery.data) {
    lastKnownPermissionsRef.current = {
      identity: sessionIdentity,
      data: permissionsQuery.data
    };
  }

  const fallbackPermissionsData =
    isSessionOrPermissionsFetching || isPermissionsFetching
      ? sessionIdentity &&
        lastKnownPermissionsRef.current?.identity === sessionIdentity
        ? lastKnownPermissionsRef.current.data
        : (lastKnownPermissionsRef.current?.data ?? null)
      : null;

  const cachedPermissionsEntries =
    queryClient.getQueriesData<PermissionsResponse>({
      queryKey: [...api.permissions.keys.all, 'my']
    });
  const cachedAnyPermissionsData = cachedPermissionsEntries.find(
    (entry) => entry[1] !== undefined
  )?.[1];

  const cachedPermissionsData =
    isReady && activeOrganizationId && userId
      ? (queryClient.getQueryData(
          api.permissions.keys.my({
            organizationId: activeOrganizationId,
            userId
          })
        ) as PermissionsResponse | undefined)
      : cachedAnyPermissionsData;

  const permissionsData =
    permissionsQuery.data ?? cachedPermissionsData ?? fallbackPermissionsData;

  const canUsePermissions = !!permissionsData;
  const isOwner = canUsePermissions
    ? (permissionsData?.isOwner ?? false)
    : false;
  const role = canUsePermissions ? (permissionsData?.role ?? '') : '';
  const dentistId = canUsePermissions
    ? ((permissionsData as { dentistId?: string | null })?.dentistId ?? null)
    : null;
  const isDentist = dentistId !== null;
  const permissionsSet = useMemo(() => {
    if (!canUsePermissions) {
      return new Set<string>();
    }
    const permissions = Array.isArray(permissionsData?.permissions)
      ? permissionsData.permissions
      : [];
    return new Set(permissions);
  }, [canUsePermissions, permissionsData?.permissions]);

  const hasPermission = (permission: string): boolean => {
    if (!canUsePermissions) return false;
    if (isOwner || permissionsSet.has(OWNER_WILDCARD)) return true;
    return permissionsSet.has(permission);
  };
  const hasAnyPermission = (permissions: string[]): boolean => {
    if (!canUsePermissions) return false;
    if (isOwner || permissionsSet.has(OWNER_WILDCARD)) return true;
    return permissions.some((p) => permissionsSet.has(p));
  };
  const hasAllPermissions = (permissions: string[]): boolean => {
    if (!canUsePermissions) return false;
    if (isOwner || permissionsSet.has(OWNER_WILDCARD)) return true;
    return permissions.every((p) => permissionsSet.has(p));
  };
  const isPermissionsReady = canUsePermissions;
  return {
    permissions: permissionsSet,
    role,
    isOwner,
    dentistId,
    isDentist,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    isPermissionsReady
  };
}
