import type { ReactNode } from 'react';

import type { Permission } from '@/constants/core/route-permissions';
import { usePermissions } from '@/hooks/common';

interface PermissionGateProps {
  permission?: Permission;
  anyOf?: Permission[];
  allOf?: Permission[];
  fallback?: ReactNode;
  children: ReactNode;
}

const emptyPermissions: Permission[] = [];

export function PermissionGate(props: PermissionGateProps) {
  const {
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    isPermissionsReady
  } = usePermissions();

  if (!isPermissionsReady) {
    return props.fallback ?? null;
  }

  const isAllowed = (() => {
    if (props.permission) {
      return hasPermission(props.permission);
    }
    if (props.anyOf && props.anyOf.length > 0) {
      return hasAnyPermission(props.anyOf);
    }
    if (props.allOf && props.allOf.length > 0) {
      return hasAllPermissions(props.allOf);
    }
    return true;
  })();

  if (!isAllowed) {
    return props.fallback ?? null;
  }

  return <>{props.children}</>;
}

interface UsePermissionGateOptions {
  permission?: Permission;
  anyOf?: Permission[];
  allOf?: Permission[];
  allowWhileLoading?: boolean;
}

export function usePermissionGate(options: UsePermissionGateOptions): boolean {
  const {
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    isPermissionsReady
  } = usePermissions();

  if (!isPermissionsReady && !options.allowWhileLoading) {
    return false;
  }

  if (options.permission) {
    return hasPermission(options.permission);
  }
  if (options.anyOf && options.anyOf.length > 0) {
    return hasAnyPermission(options.anyOf);
  }
  if (options.allOf && options.allOf.length > 0) {
    return hasAllPermissions(options.allOf);
  }
  return true;
}

export const allowWhileLoadingPermissions = {
  allowWhileLoading: true,
  anyOf: emptyPermissions
} as const;
