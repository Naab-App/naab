import { useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';

import { api } from '@/api';

const OWNER_WILDCARD = '*';

export function usePermissions() {
  const sessionQuery = useQuery(api.auth.queryOptions.session());
  const sessionPayload = sessionQuery.data as
    | Awaited<ReturnType<typeof api.auth.functions.getSession>>
    | undefined;
  const sessionData = sessionPayload?.data?.session as
    | { activeOrganizationId?: string | null }
    | undefined;
  const activeOrganizationId = sessionData?.activeOrganizationId ?? null;
  const userId = sessionPayload?.data?.user?.id ?? null;
  const isReady = !!userId && !!activeOrganizationId;

  const permissionsQuery = useQuery({
    ...api.permissions.queryOptions.my({
      enabled: isReady,
      organizationId: activeOrganizationId,
      userId
    })
  });

  const canUsePermissions = isReady && !!permissionsQuery.data;
  const isOwner = canUsePermissions
    ? (permissionsQuery.data?.isOwner ?? false)
    : false;
  const role = canUsePermissions ? (permissionsQuery.data?.role ?? '') : '';
  const dentistId = canUsePermissions
    ? ((permissionsQuery.data as { dentistId?: string | null })?.dentistId ??
      null)
    : null;
  const isDentist = dentistId !== null;
  const permissionsSet = useMemo(() => {
    if (!canUsePermissions) {
      return new Set<string>();
    }
    const permissions = Array.isArray(permissionsQuery.data?.permissions)
      ? permissionsQuery.data.permissions
      : [];
    return new Set(permissions);
  }, [canUsePermissions, permissionsQuery.data?.permissions]);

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
