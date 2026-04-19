import * as React from 'react';
import type {
  DataTableRowActionsConfig,
  ResolvedDataTableRowAction
} from '@/@types/common/data-table';
import { DotsThreeVerticalIcon } from '@phosphor-icons/react';
import { renderActionIcon } from '@/components/common/data-table/data-table-row-action-utils';
import { DisabledTooltipButton } from '@/components/common/disabled-tooltip-button';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import {
  Menu,
  MenuItem,
  MenuPopup,
  MenuSeparator,
  MenuTrigger
} from '@/components/ui/menu';
import { useMouseImmediatePress } from '@/hooks/common/mouse-immediate-press';
import { cn } from '@/utils/common/cn';

interface DataTableRowActionsCellProps<TData> {
  row: TData;
  rowActions: DataTableRowActionsConfig<TData>;
  actions: ResolvedDataTableRowAction<TData>[];
}

export function DataTableRowActionsCell<TData>(
  props: DataTableRowActionsCellProps<TData>
) {
  const mouseImmediatePress = useMouseImmediatePress();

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
          {menuActions.map((action, index) => (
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
      {inlineActions.map((action) => {
        const actionPress = mouseImmediatePress.bindPress((_event) => {
          action.onClick(props.row);
        });
        const resolvedIconVariant =
          action.inlineButtonVariant ??
          (action.destructive ? 'emptyDestructive' : 'ghost');
        const resolvedTextVariant =
          action.inlineButtonVariant ??
          (action.destructive ? 'emptyDestructive' : 'outline');
        const resolvedIconSize =
          action.inlineButtonSize === 'sm' ? 'iconSm' : 'equal';
        const iconRowGhostClasses =
          resolvedIconVariant === 'ghost'
            ? 'text-text-secondary hover:text-secondary-foreground hover:bg-secondary/50'
            : undefined;

        return isIconStyle ? (
          action.disabled && action.disabledReason ? (
            <span
              key={action.key}
              className="inline-flex"
              onClick={(event) => event.stopPropagation()}
              onPointerDown={(event) => event.stopPropagation()}
            >
              <DisabledTooltipButton
                kind="icon"
                variant={resolvedIconVariant}
                size={resolvedIconSize}
                className={cn(
                  'size-9',
                  iconRowGhostClasses,
                  action.inlineButtonClassName
                )}
                reason={action.disabledReason}
              >
                {renderActionIcon(action.icon, 'size-5')}
              </DisabledTooltipButton>
            </span>
          ) : (
            <IconButton
              key={action.key}
              variant={resolvedIconVariant}
              size={resolvedIconSize}
              className={cn(
                'size-9',
                iconRowGhostClasses,
                action.inlineButtonClassName
              )}
              tooltip={action.label}
              disabled={action.disabled}
              onPointerDown={(event) => {
                event.stopPropagation();
                actionPress.onPointerDown(event);
              }}
              onPointerUp={(event) => {
                event.stopPropagation();
                actionPress.onPointerUp(event);
              }}
              onPointerCancel={(event) => {
                event.stopPropagation();
                actionPress.onPointerCancel(event);
              }}
              onClick={(event) => {
                event.stopPropagation();
                actionPress.onClick(event);
              }}
              icon={renderActionIcon(action.icon, 'size-5')}
            />
          )
        ) : (
          <Button
            key={action.key}
            variant={resolvedTextVariant}
            size={action.inlineButtonSize ?? 'sm'}
            className={action.inlineButtonClassName}
            disabled={action.disabled}
            onPointerDown={(event) => {
              event.stopPropagation();
              actionPress.onPointerDown(event);
            }}
            onPointerUp={(event) => {
              event.stopPropagation();
              actionPress.onPointerUp(event);
            }}
            onPointerCancel={(event) => {
              event.stopPropagation();
              actionPress.onPointerCancel(event);
            }}
            onClick={(event) => {
              event.stopPropagation();
              actionPress.onClick(event);
            }}
          >
            {renderActionIcon(action.icon)}
            <span>{action.label}</span>
          </Button>
        );
      })}
    </div>
  );
}
