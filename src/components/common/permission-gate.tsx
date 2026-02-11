import type { ReactNode } from 'react';

import type { Permission } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common';
import {
  hasAllPermission,
  hasAnyPermission,
  hasPermission
} from '@/utils/core/permission-evaluator';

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
    permissionsData,
    isPermissionsReady
  } = usePermissions();

  if (!isPermissionsReady) {
    return props.fallback ?? null;
  }

  const isAllowed = (() => {
    if (props.permission) {
      return hasPermission(permissionsData, props.permission);
    }
    if (props.anyOf && props.anyOf.length > 0) {
      return hasAnyPermission(permissionsData, props.anyOf);
    }
    if (props.allOf && props.allOf.length > 0) {
      return hasAllPermission(permissionsData, props.allOf);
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
    permissionsData,
    isPermissionsReady
  } = usePermissions();

  if (!isPermissionsReady && !options.allowWhileLoading) {
    return false;
  }

  if (options.permission) {
    return hasPermission(permissionsData, options.permission);
  }
  if (options.anyOf && options.anyOf.length > 0) {
    return hasAnyPermission(permissionsData, options.anyOf);
  }
  if (options.allOf && options.allOf.length > 0) {
    return hasAllPermission(permissionsData, options.allOf);
  }
  return true;
}

export const allowWhileLoadingPermissions = {
  allowWhileLoading: true,
  anyOf: emptyPermissions
} as const;
