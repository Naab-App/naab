import * as React from 'react';

import { DotsThreeVerticalIcon, type Icon } from '@phosphor-icons/react';

import type {
  DataTableRowActionIcon,
  DataTableRowActionsConfig,
  ResolvedDataTableRowAction
} from '@/@types/common/data-table';
import {
  ContextMenuItem,
  ContextMenuSeparator
} from '@/components/ui/context-menu';
import { Button } from '@/components/ui/button';
import {
  Menu,
  MenuItem,
  MenuPopup,
  MenuSeparator,
  MenuTrigger
} from '@/components/ui/menu';
import { cn } from '@/utils/common';

interface DataTableRowActionsCellProps<TData> {
  row: TData;
  rowActions: DataTableRowActionsConfig<TData>;
  actions: ResolvedDataTableRowAction<TData>[];
}

interface DataTableRowContextMenuItemsProps<TData> {
  row: TData;
  actions: ResolvedDataTableRowAction<TData>[];
}

function resolveActionFlag<TData>(
  value: boolean | ((row: TData) => boolean) | undefined,
  row: TData
): boolean {
  if (typeof value === 'function') {
    return value(row);
  }
  return Boolean(value);
}

function renderActionIcon(icon?: DataTableRowActionIcon, className = 'size-4') {
  if (!icon) {
    return null;
  }
  if (React.isValidElement(icon)) {
    return icon;
  }
  if (typeof icon === 'function' || typeof icon === 'object') {
    const IconComponent = icon as Icon;
    return <IconComponent className={className} />;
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

export function DataTableRowActionsCell<TData>(
  props: DataTableRowActionsCellProps<TData>
) {
  if (props.actions.length === 0) {
    return null;
  }

  if (props.rowActions.mode === 'menu') {
    const menuActions = props.actions.filter((action) => !action.hideInDropdown);
    if (menuActions.length === 0) {
      return null;
    }

    return (
      <Menu>
        <MenuTrigger
          render={
            <Button
              variant="ghost"
              size="equal"
              className="size-9"
            />
          }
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
          {action.separatorBefore && index > 0 ? <ContextMenuSeparator /> : null}
          <ContextMenuItem
            icon={renderActionIcon(action.icon)}
            destructive={action.destructive}
            disabled={action.disabled}
            onSelect={() => {
              action.onClick(props.row);
            }}
          >
            {action.label}
          </ContextMenuItem>
        </React.Fragment>
      ))}
    </>
  );
}
