import { createElement, isValidElement, type ReactNode } from 'react';
import type { Icon, IconProps } from '@phosphor-icons/react';
import type { ButtonProps } from '@/components/ui/button';
import { Button, buttonVariants } from '@/components/ui/button';
import type { IconButtonProps } from '@/components/ui/icon-button';
import { IconButton, iconButtonVariants } from '@/components/ui/icon-button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { cn } from '@/utils/common/cn';

interface LimitedRegularButtonProps extends ButtonProps {
  kind?: 'button';
  disabledReason?: ReactNode;
}

interface LimitedIconButtonProps extends IconButtonProps {
  kind: 'icon';
  disabledReason?: ReactNode;
}

type LimitedButtonProps = LimitedRegularButtonProps | LimitedIconButtonProps;

const DEFAULT_ICON_PROPS: IconProps = {
  weight: 'regular',
  className: 'size-5 shrink-0'
};

const SUCCESS_DISABLED_BORDER =
  'border-transparent hover:border-transparent active:border-transparent';

const DISABLED_TOOLTIP_TRIGGER_CLASS =
  'cursor-not-allowed pointer-events-auto';

function renderIcon(icon: Icon | ReactNode, iconProps?: Partial<IconProps>) {
  if (icon == null) {
    return icon;
  }
  if (isValidElement(icon)) {
    return icon;
  }
  if (typeof icon === 'function' || typeof icon === 'object') {
    return createElement(icon as Icon, {
      ...DEFAULT_ICON_PROPS,
      ...iconProps,
      className: cn(DEFAULT_ICON_PROPS.className, iconProps?.className)
    });
  }

  return icon;
}

export function LimitedButton(props: LimitedButtonProps) {
  const showDisabledReason = Boolean(props.disabled && props.disabledReason);

  if (showDisabledReason) {
    const isIcon = props.kind === 'icon';
    const shellClassName = cn(
      isIcon
        ? iconButtonVariants({
            variant: props.variant,
            size: props.size,
            roundness: props.roundness,
            disabled: true
          })
        : buttonVariants({
            variant: props.variant,
            size: props.size,
            layout: props.layout,
            roundness: props.roundness,
            disabled: true
          }),
      props.variant === 'success' && SUCCESS_DISABLED_BORDER,
      props.className
    );
    const content = isIcon
      ? props.icon != null
        ? renderIcon(props.icon, props.iconProps)
        : (props.children ?? null)
      : props.children;

    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger
            className={cn(DISABLED_TOOLTIP_TRIGGER_CLASS, shellClassName)}
          >
            {content}
          </TooltipTrigger>
          <TooltipContent variant="error" className="max-w-xs">
            {props.disabledReason}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  if (props.kind === 'icon') {
    const {
      kind: _kind,
      disabledReason: _disabledReason,
      ...iconButtonProps
    } = props;

    return <IconButton {...iconButtonProps} />;
  }

  const {
    kind: _kind,
    disabledReason: _disabledReason,
    ...buttonProps
  } = props;

  return <Button {...buttonProps} />;
}
