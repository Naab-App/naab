import { useSuspenseQuery } from '@tanstack/react-query';

import { myPermissionsQueryOptions } from '@/api/permissions';

const OWNER_WILDCARD = '*';

export function usePermissions() {
  const { data } = useSuspenseQuery(myPermissionsQueryOptions());

  const permissionsSet = new Set(data.permissions);

  const hasPermission = (permission: string): boolean => {
    if (data.isOwner || permissionsSet.has(OWNER_WILDCARD)) return true;
    return permissionsSet.has(permission);
  };

  const hasAnyPermission = (permissions: string[]): boolean => {
    if (data.isOwner || permissionsSet.has(OWNER_WILDCARD)) return true;
    return permissions.some((p) => permissionsSet.has(p));
  };

  const hasAllPermissions = (permissions: string[]): boolean => {
    if (data.isOwner || permissionsSet.has(OWNER_WILDCARD)) return true;
    return permissions.every((p) => permissionsSet.has(p));
  };

  return {
    permissions: permissionsSet,
    role: data.role,
    isOwner: data.isOwner,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions
  };
}
