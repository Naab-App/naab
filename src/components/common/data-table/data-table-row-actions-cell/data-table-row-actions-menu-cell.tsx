import * as React from 'react';
import type {
  DataTableRowActionsConfig,
  ResolvedDataTableRowAction
} from '@/@types/common/data-table';
import { DotsThreeVerticalIcon } from '@phosphor-icons/react';
import { renderActionIcon } from './data-table-row-action-utils';
import { IconButton } from '@/components/ui/icon-button';
import {
  Menu,
  MenuItem,
  MenuPopup,
  MenuSeparator,
  MenuTrigger
} from '@/components/ui/menu';

interface DataTableRowActionsMenuCellProps<TData> {
  row: TData;
  rowActions: DataTableRowActionsConfig<TData>;
  actions: ResolvedDataTableRowAction<TData>[];
}

export function DataTableRowActionsMenuCell<TData>(
  props: DataTableRowActionsMenuCellProps<TData>
) {
  return (
    <Menu>
      <MenuTrigger
        render={
          <IconButton
            variant="ghost"
            size="iconMd"
            icon={DotsThreeVerticalIcon}
            iconProps={{ className: 'size-5' }}
            tooltip={false}
          />
        }
        onClick={(event) => event.stopPropagation()}
        onPointerDown={(event) => event.stopPropagation()}
      />
      <MenuPopup
        align="end"
        className={props.rowActions.menuWidthClassName ?? 'w-48'}
      >
        {props.actions.map((action, index) => (
          <React.Fragment key={action.key}>
            {action.separatorBefore && index > 0 ? <MenuSeparator /> : null}
            <MenuItem
              className="cursor-pointer"
              disabled={action.disabled}
              title={action.disabled ? action.disabledReason : undefined}
              variant={action.destructive ? 'destructive' : 'default'}
              onClick={(event) => {
                event.stopPropagation();
                action.onClick(props.row);
              }}
            >
              {renderActionIcon(action.icon)}
              {action.label}
            </MenuItem>
          </React.Fragment>
        ))}
      </MenuPopup>
    </Menu>
  );
}
