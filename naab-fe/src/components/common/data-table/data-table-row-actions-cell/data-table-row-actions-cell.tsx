import * as React from 'react';
import type {
  DataTableRowActionsConfig,
  ResolvedDataTableRowAction
} from '@/@types/common/data-table';
import { DotsThreeVerticalIcon } from '@phosphor-icons/react';
import { renderActionIcon } from './data-table-row-action-utils';
import { LimitedButton } from '@/components/common/limited-button';
import { TruncateText } from '@/components/common/truncate-text';
import { IconButton } from '@/components/ui/icon-button';
import {
  Menu,
  MenuItem,
  MenuPopup,
  MenuSeparator,
  MenuTrigger
} from '@/components/ui/menu';
import {
  useMouseImmediatePress,
  type MouseImmediatePressEvent
} from '@/hooks/common/mouse-immediate-press';
import { cn } from '@/utils/common/cn';

interface DataTableRowActionsCellProps<TData> {
  row: TData;
  rowActions: DataTableRowActionsConfig<TData>;
  actions: ResolvedDataTableRowAction<TData>[];
}

function haltPropagation<E extends React.SyntheticEvent>(
  handler?: (event: E) => void
) {
  return (event: E) => {
    event.stopPropagation();
    handler?.(event);
  };
}

function inlineRowHandlers<TData>(
  action: ResolvedDataTableRowAction<TData>,
  row: TData,
  bindPress: ReturnType<typeof useMouseImmediatePress>['bindPress']
) {
  const onIntent = () => action.onIntent?.(row);
  const press = bindPress((_event: MouseImmediatePressEvent<Element>) => {
    action.onClick(row);
  });

  return {
    onFocus: onIntent,
    onMouseEnter: onIntent,
    onPointerDown: haltPropagation(press.onPointerDown),
    onPointerUp: haltPropagation(press.onPointerUp),
    onPointerCancel: haltPropagation(press.onPointerCancel),
    onClick: haltPropagation(press.onClick)
  };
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
      (action) => !action.hideInDropdown && !action.disabled
    );
    if (menuActions.length === 0) {
      return null;
    }

    return (
      <Menu>
        <MenuTrigger
          data-row-actions-menu-trigger=""
          render={
            <IconButton
              variant="ghost"
              size="iconMd"
              icon={DotsThreeVerticalIcon}
              iconProps={{ className: 'size-5' }}
              className="data-popup-open:bg-secondary data-popup-open:text-secondary-foreground"
              tooltip={false}
            />
          }
          onClick={haltPropagation()}
          onPointerDown={haltPropagation()}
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
                variant={action.destructive ? 'destructive' : 'default'}
                onFocus={() => action.onIntent?.(props.row)}
                onMouseEnter={() => action.onIntent?.(props.row)}
                onClick={haltPropagation(() => action.onClick(props.row))}
              >
                {renderActionIcon(action.icon)}
                <TruncateText className="text-inherit">
                  {action.label}
                </TruncateText>
              </MenuItem>
            </React.Fragment>
          ))}
        </MenuPopup>
      </Menu>
    );
  }

  const inlineActions = props.actions.filter((action) => !action.hideInInline);
  if (inlineActions.length === 0) {
    return null;
  }

  const isIconStyle = (props.rowActions.inlineStyle ?? 'icon') === 'icon';

  return (
    <div
      className={cn(
        'flex items-center',
        isIconStyle ? 'justify-end gap-1' : 'justify-center gap-2'
      )}
    >
      {inlineActions.map((action) => {
        const handlers = inlineRowHandlers(
          action,
          props.row,
          mouseImmediatePress.bindPress
        );
        const variant =
          action.inlineButtonVariant ??
          (action.destructive
            ? 'emptyDestructive'
            : isIconStyle
              ? 'ghost'
              : 'outline');

        if (isIconStyle) {
          return (
            <span
              key={action.key}
              className="inline-flex"
              onClick={haltPropagation()}
              onPointerDown={haltPropagation()}
            >
              <LimitedButton
                kind="icon"
                variant={variant}
                size={action.inlineButtonSize === 'sm' ? 'iconSm' : 'equal'}
                className={cn(
                  'size-9',
                  variant === 'ghost' &&
                    'text-text-secondary hover:text-secondary-foreground hover:bg-secondary/50',
                  action.inlineButtonClassName
                )}
                tooltip={action.label}
                disabled={action.disabled}
                disabledReason={action.disabledReason}
                {...handlers}
                icon={renderActionIcon(action.icon, 'size-5')}
              />
            </span>
          );
        }

        return (
          <LimitedButton
            key={action.key}
            variant={variant}
            size={action.inlineButtonSize ?? 'sm'}
            className={action.inlineButtonClassName}
            disabled={action.disabled}
            disabledReason={action.disabledReason}
            {...handlers}
          >
            {renderActionIcon(action.icon)}
            <TruncateText className="text-inherit">{action.label}</TruncateText>
          </LimitedButton>
        );
      })}
    </div>
  );
}
