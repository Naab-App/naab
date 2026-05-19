import * as React from 'react';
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
  if (typeof value === 'function') {
    return value(row);
  }

  return !!value;
}

export function renderActionIcon(
  icon?: DataTableRowActionIcon,
  className = 'size-4'
) {
  if (!icon) {
    return null;
  }

  if (React.isValidElement(icon)) {
    return icon;
  }

  if (typeof icon === 'function' || typeof icon === 'object') {
    const IconComponent = icon as Icon;

    return <IconComponent className={className} weight="regular" />;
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

  const actions = rowActions.getActions(row) ?? [];

  return actions
    .filter((action) => !resolveActionFlag(action.hidden, row))
    .filter((action) => {
      if (!action.permission && !action.rowPermission) {
        return true;
      }
      if (!isPermissionsReady) {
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
  return !!(
    rowActions?.enableRowContextMenu &&
    actions.some((action) => !action.hideInDropdown && !action.disabled)
  );
}
