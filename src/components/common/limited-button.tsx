import * as React from 'react';
import type { ReactNode } from 'react';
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

function renderIcon(icon: Icon | ReactNode, iconProps?: Partial<IconProps>) {
  if (icon === null || icon === undefined) {
    return icon;
  }
  if (React.isValidElement(icon)) {
    return icon;
  }
  if (typeof icon === 'function' || typeof icon === 'object') {
    return React.createElement(icon as Icon, {
      ...DEFAULT_ICON_PROPS,
      ...iconProps,
      className: cn(DEFAULT_ICON_PROPS.className, iconProps?.className)
    });
  }

  return icon;
}

interface DisabledReasonTooltipProps {
  children: ReactNode;
  className?: string;
  reason: ReactNode;
}

function DisabledReasonTooltip(props: DisabledReasonTooltipProps) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger
          aria-disabled="true"
          className={cn(
            'cursor-not-allowed pointer-events-auto',
            props.className
          )}
        >
          {props.children}
        </TooltipTrigger>
        <TooltipContent variant="error" className="max-w-xs">
          {props.reason}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

function LimitedRegularButton(props: LimitedRegularButtonProps) {
  const {
    kind: _kind,
    disabledReason,
    disabled,
    className,
    children,
    ...buttonProps
  } = props;
  const isDisabledWithReason = disabled && !!disabledReason;
  if (isDisabledWithReason) {
    return (
      <DisabledReasonTooltip
        reason={disabledReason}
        className={cn(
          buttonVariants({
            variant: props.variant,
            size: props.size,
            layout: props.layout,
            roundness: props.roundness,
            disabled: true
          }),
          props.variant === 'success' &&
            'border-transparent hover:border-transparent active:border-transparent',
          className
        )}
      >
        {children}
      </DisabledReasonTooltip>
    );
  }

  return (
    <Button disabled={disabled} className={className} {...buttonProps}>
      {children}
    </Button>
  );
}

function LimitedIconButton(props: LimitedIconButtonProps) {
  const {
    kind: _kind,
    disabledReason,
    disabled,
    className,
    children,
    icon,
    iconProps,
    ...iconButtonProps
  } = props;
  const isDisabledWithReason = disabled && !!disabledReason;
  if (isDisabledWithReason) {
    const iconContent =
      icon !== undefined ? renderIcon(icon, iconProps) : (children ?? null);

    return (
      <DisabledReasonTooltip
        reason={disabledReason}
        className={cn(
          iconButtonVariants({
            variant: props.variant,
            size: props.size,
            roundness: props.roundness,
            disabled: true
          }),
          props.variant === 'success' &&
            'border-transparent hover:border-transparent active:border-transparent',
          className
        )}
      >
        {iconContent}
      </DisabledReasonTooltip>
    );
  }

  return (
    <IconButton
      disabled={disabled}
      className={className}
      icon={icon}
      iconProps={iconProps}
      {...iconButtonProps}
    >
      {children}
    </IconButton>
  );
}

export function LimitedButton(props: LimitedButtonProps) {
  if (props.kind === 'icon') {
    return <LimitedIconButton {...props} />;
  }

  return <LimitedRegularButton {...props} />;
}
