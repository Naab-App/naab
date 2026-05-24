import { createElement, isValidElement, type ReactNode } from 'react';
import type {
  DataTableRowActionIcon,
  DataTableRowActionsConfig,
  ResolvedDataTableRowAction
} from '@/@types/common/data-table';
import type { Icon } from '@phosphor-icons/react';
import {
  type PermissionData,
  canAccess,
  canAccessRow
} from '@/utils/core/permissions/permission-evaluator';

function resolveActionFlag<TData>(
  value: boolean | ((row: TData) => boolean) | undefined,
  row: TData
): boolean {
  return typeof value === 'function' ? value(row) : Boolean(value);
}

export function renderActionIcon(
  icon?: DataTableRowActionIcon,
  className = 'size-4'
): ReactNode {
  if (!icon) {
    return null;
  }
  if (isValidElement(icon)) {
    return icon;
  }
  if (typeof icon === 'function' || typeof icon === 'object') {
    return createElement(icon as Icon, { className, weight: 'regular' });
  }

  return icon;
}

export function resolveDataTableRowActions<TData>(
  row: TData,
  rowActions?: DataTableRowActionsConfig<TData>,
  permissionData?: PermissionData | null,
  isPermissionsReady = true
): ResolvedDataTableRowAction<TData>[] {
  if (!rowActions) {
    return [];
  }

  return (rowActions.getActions(row) ?? [])
    .filter((action) => {
      if (resolveActionFlag(action.hidden, row)) {
        return false;
      }
      if ((action.permission || action.rowPermission) && !isPermissionsReady) {
        return false;
      }

      return (
        canAccess(permissionData, action.permission) &&
        canAccessRow(permissionData, row, action.rowPermission)
      );
    })
    .map((action) => ({
      ...action,
      disabled: resolveActionFlag(action.disabled, row),
      hideInInline: resolveActionFlag(action.hideInInline, row),
      hideInDropdown: resolveActionFlag(action.hideInDropdown, row)
    }));
}

export function shouldShowDataTableRowContextMenu<TData>(
  rowActions: DataTableRowActionsConfig<TData> | undefined,
  actions: ResolvedDataTableRowAction<TData>[]
): boolean {
  return (
    rowActions?.enableRowContextMenu === true &&
    actions.some((action) => !action.hideInDropdown && !action.disabled)
  );
}
