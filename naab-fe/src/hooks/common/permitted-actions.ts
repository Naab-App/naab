import { useMemo } from 'react';
import type {
  PermissionProtectedAction,
  RowPermissionProtectedAction
} from '@/@types/common/permissions';
import { usePermissions } from '@/hooks/common/permissions';

export function usePermittedAction<TAction extends PermissionProtectedAction>(
  action: TAction | null | undefined
): TAction | undefined {
  const permissions = usePermissions();

  return useMemo(() => {
    if (!action) {
      return undefined;
    }
    if (!action.permission) {
      return action;
    }
    if (!permissions.isPermissionsReady) {
      return undefined;
    }

    return permissions.canAccess(action.permission) ? action : undefined;
  }, [action, permissions]);
}

export function usePermittedActions<TAction extends PermissionProtectedAction>(
  actions: readonly TAction[]
): TAction[] {
  const permissions = usePermissions();

  return useMemo(() => {
    return actions.filter((action) => {
      if (!action.permission) {
        return true;
      }
      if (!permissions.isPermissionsReady) {
        return false;
      }

      return permissions.canAccess(action.permission);
    });
  }, [actions, permissions]);
}

export function usePermittedRowActions<
  TData,
  TAction extends RowPermissionProtectedAction<TData>
>(row: TData, actions: readonly TAction[]): TAction[] {
  const permissions = usePermissions();

  return useMemo(() => {
    return actions.filter((action) => {
      if (!action.permission && !action.rowPermission) {
        return true;
      }
      if (!permissions.isPermissionsReady) {
        return false;
      }

      return (
        permissions.canAccess(action.permission) &&
        permissions.canAccessRow(row, action.rowPermission)
      );
    });
  }, [actions, permissions, row]);
}
