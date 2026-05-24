import type { ReactNode } from 'react';
import type { Permission } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';

interface PermissionGateProps {
  permission: Permission;
  fallback?: ReactNode;
  children: ReactNode;
}

export function PermissionGate(props: PermissionGateProps) {
  const permissions = usePermissions();

  if (!permissions.isPermissionsReady) {
    return props.fallback ?? null;
  }
  if (!permissions.hasPermission(props.permission)) {
    return props.fallback ?? null;
  }

  return props.children;
}

interface UsePermissionGateOptions {
  permission: Permission;
}

export function usePermissionGate(options: UsePermissionGateOptions): boolean {
  const permissions = usePermissions();

  if (!permissions.isPermissionsReady) {
    return false;
  }

  return permissions.hasPermission(options.permission);
}
