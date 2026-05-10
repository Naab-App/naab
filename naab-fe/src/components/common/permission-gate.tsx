import type { ReactNode } from 'react';
import type { PermissionRequirement } from '@/@types/common/permissions';
import type { Permission } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';

interface PermissionGateProps {
  permission?: Permission;
  anyOf?: Permission[];
  allOf?: Permission[];
  requirement?: PermissionRequirement;
  fallback?: ReactNode;
  loadingFallback?: ReactNode;
  children: ReactNode;
}

const emptyPermissions: Permission[] = [];

export function PermissionGate(props: PermissionGateProps) {
  const permissions = usePermissions();

  if (!permissions.isPermissionsReady) {
    return props.loadingFallback ?? props.fallback ?? null;
  }

  const isAllowed = permissions.canAccess(
    props.requirement ?? getPermissionRequirement(props)
  );

  if (!isAllowed) {
    return props.fallback ?? null;
  }

  return <>{props.children}</>;
}

interface UsePermissionGateOptions {
  permission?: Permission;
  anyOf?: Permission[];
  allOf?: Permission[];
  requirement?: PermissionRequirement;
  allowWhileLoading?: boolean;
}

export function usePermissionGate(options: UsePermissionGateOptions): boolean {
  const permissions = usePermissions();

  if (!permissions.isPermissionsReady && !options.allowWhileLoading) {
    return false;
  }
  if (!permissions.isPermissionsReady && options.allowWhileLoading) {
    return true;
  }

  return permissions.canAccess(
    options.requirement ?? getPermissionRequirement(options)
  );
}

export const allowWhileLoadingPermissions = {
  allowWhileLoading: true,
  anyOf: emptyPermissions
} as const;

function getPermissionRequirement(options: {
  permission?: Permission;
  anyOf?: readonly Permission[];
  allOf?: readonly Permission[];
}): PermissionRequirement | undefined {
  if (options.permission) {
    return { permission: options.permission };
  }
  if (options.anyOf && options.anyOf.length > 0) {
    return { anyOf: options.anyOf };
  }
  if (options.allOf && options.allOf.length > 0) {
    return { allOf: options.allOf };
  }

  return undefined;
}
