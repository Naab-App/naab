import * as React from 'react';
import type { ResolvedDataTableRowAction } from '@/@types/common/data-table';
import { renderActionIcon } from './data-table-row-action-utils';
import { TruncateText } from '@/components/common/truncate-text';
import {
  ContextMenuItem,
  ContextMenuSeparator
} from '@/components/ui/context-menu';

interface DataTableRowContextMenuItemsProps<TData> {
  row: TData;
  actions: ResolvedDataTableRowAction<TData>[];
}

export function DataTableRowContextMenuItems<TData>(
  props: DataTableRowContextMenuItemsProps<TData>
) {
  const dropdownActions = props.actions.filter(
    (action) => !action.hideInDropdown
  );

  return (
    <>
      {dropdownActions.map((action, index) => (
        <React.Fragment key={action.key}>
          {action.separatorBefore && index > 0 ? (
            <ContextMenuSeparator />
          ) : null}
          <ContextMenuItem
            icon={renderActionIcon(action.icon)}
            destructive={action.destructive}
            disabled={action.disabled}
            title={action.disabled ? action.disabledReason : undefined}
            onFocus={() => action.onIntent?.(props.row)}
            onMouseEnter={() => action.onIntent?.(props.row)}
            onSelect={() => {
              action.onClick(props.row);
            }}
          >
            <TruncateText className="text-inherit">{action.label}</TruncateText>
          </ContextMenuItem>
        </React.Fragment>
      ))}
    </>
  );
}
