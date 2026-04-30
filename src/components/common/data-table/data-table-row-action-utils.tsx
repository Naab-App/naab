import * as React from 'react';
import type {
  DataTableRowActionIcon,
  DataTableRowActionsConfig,
  ResolvedDataTableRowAction
} from '@/@types/common/data-table';
import type { Icon } from '@phosphor-icons/react';

function resolveActionFlag<TData>(
  value: boolean | ((row: TData) => boolean) | undefined,
  row: TData
): boolean {
  if (typeof value === 'function') {
    return value(row);
  }

  return Boolean(value);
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
  rowActions?: DataTableRowActionsConfig<TData>
): ResolvedDataTableRowAction<TData>[] {
  if (!rowActions) {
    return [];
  }

  const actions = rowActions.getActions(row) ?? [];

  return actions
    .filter((action) => !resolveActionFlag(action.hidden, row))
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
  return Boolean(
    rowActions?.enableRowContextMenu &&
    actions.some((action) => !action.hideInDropdown)
  );
}
