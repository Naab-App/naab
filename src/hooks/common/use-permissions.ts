import { useMemo } from 'react';

import { getSessionFn, sessionQueryOptions } from '@/api/auth';
import { myPermissionsQueryOptions } from '@/api/permissions';
import { useQuery } from '@tanstack/react-query';

const OWNER_WILDCARD = '*';

export function usePermissions() {
  const sessionQuery = useQuery({
    ...sessionQueryOptions(),
    staleTime: 0
  });
  const sessionPayload = sessionQuery.data as
    | Awaited<ReturnType<typeof getSessionFn>>
    | undefined;
  const sessionData = sessionPayload?.data?.session as
    | { activeOrganizationId?: string | null }
    | undefined;
  const activeOrganizationId = sessionData?.activeOrganizationId ?? null;
  const userId = sessionPayload?.data?.user?.id ?? null;
  const isReady = !!userId && !!activeOrganizationId;

  const { data: permissionsData } = useQuery({
    ...myPermissionsQueryOptions({
      enabled: isReady,
      organizationId: activeOrganizationId,
      userId
    })
  });

  const canUsePermissions = isReady || !!permissionsData;
  const permissions = canUsePermissions
    ? (permissionsData?.permissions ?? [])
    : [];
  const isOwner = canUsePermissions
    ? (permissionsData?.isOwner ?? false)
    : false;
  const role = canUsePermissions ? (permissionsData?.role ?? '') : '';
  const dentistId = canUsePermissions
    ? ((permissionsData as { dentistId?: string | null })?.dentistId ?? null)
    : null;
  const isDentist = dentistId !== null;
  const permissionsSet = useMemo(() => new Set(permissions), [permissions]);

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
  return {
    permissions: permissionsSet,
    role,
    isOwner,
    dentistId,
    isDentist,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions
  };
}
