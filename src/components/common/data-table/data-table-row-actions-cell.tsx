import * as React from 'react';
import type {
  DataTableRowActionsConfig,
  ResolvedDataTableRowAction
} from '@/@types/common/data-table';
import { DotsThreeVerticalIcon } from '@phosphor-icons/react';
import { renderActionIcon } from '@/components/common/data-table/data-table-row-action-utils';
import { Button } from '@/components/ui/button';
import {
  Menu,
  MenuItem,
  MenuPopup,
  MenuSeparator,
  MenuTrigger
} from '@/components/ui/menu';
import { cn } from '@/utils/common/cn';

interface DataTableRowActionsCellProps<TData> {
  row: TData;
  rowActions: DataTableRowActionsConfig<TData>;
  actions: ResolvedDataTableRowAction<TData>[];
}

export function DataTableRowActionsCell<TData>(
  props: DataTableRowActionsCellProps<TData>
) {
  if (props.actions.length === 0) {
    return null;
  }

  if (props.rowActions.mode === 'menu') {
    const menuActions = props.actions.filter(
      (action) => !action.hideInDropdown
    );
    if (menuActions.length === 0) {
      return null;
    }

    return (
      <Menu>
        <MenuTrigger
          render={<Button variant="ghost" size="iconMd" />}
          onClick={(event) => event.stopPropagation()}
          onPointerDown={(event) => event.stopPropagation()}
        >
          <DotsThreeVerticalIcon className="size-5" />
        </MenuTrigger>
        <MenuPopup
          align="end"
          className={props.rowActions.menuWidthClassName ?? 'w-48'}
        >
          {menuActions.map((action, index) => (
            <React.Fragment key={action.key}>
              {action.separatorBefore && index > 0 ? <MenuSeparator /> : null}
              <MenuItem
                className="cursor-pointer"
                disabled={action.disabled}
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

  const inlineStyle = props.rowActions.inlineStyle ?? 'icon';
  const isIconStyle = inlineStyle === 'icon';
  const inlineActions = props.actions.filter((action) => !action.hideInInline);

  if (inlineActions.length === 0) {
    return null;
  }

  return (
    <div
      className={cn(
        'flex items-center',
        isIconStyle ? 'justify-end gap-1' : 'justify-center gap-2'
      )}
    >
      {inlineActions.map((action) => (
        <Button
          key={action.key}
          variant={
            action.inlineButtonVariant ?? (isIconStyle ? 'ghost' : 'outline')
          }
          size={action.inlineButtonSize ?? (isIconStyle ? 'equal' : 'sm')}
          className={cn(
            isIconStyle && 'size-9',
            isIconStyle &&
              !action.destructive &&
              'text-text-secondary hover:text-secondary-foreground hover:bg-secondary/50',
            isIconStyle &&
              action.destructive &&
              'text-destructive hover:text-destructive hover:bg-destructive/10',
            action.inlineButtonClassName
          )}
          title={action.label}
          aria-label={action.label}
          disabled={action.disabled}
          onClick={(event) => {
            event.stopPropagation();
            action.onClick(props.row);
          }}
          onPointerDown={(event) => event.stopPropagation()}
        >
          {isIconStyle ? (
            renderActionIcon(action.icon, 'size-5')
          ) : (
            <>
              {renderActionIcon(action.icon)}
              <span>{action.label}</span>
            </>
          )}
        </Button>
      ))}
    </div>
  );
}
