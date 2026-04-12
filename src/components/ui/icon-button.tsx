import * as React from 'react';
import type { Icon, IconProps } from '@phosphor-icons/react';
import { Button, type ButtonProps } from '@/components/ui/button';
import {
  Tooltip,
  TooltipPopup,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { cn } from '@/utils/common/cn';

export type IconButtonProps = Omit<
  ButtonProps,
  | 'prefixIcon'
  | 'suffixIcon'
  | 'prefixIconProps'
  | 'suffixIconProps'
  | 'children'
> & {
  icon: Icon | React.ReactNode;
  iconProps?: Partial<IconProps>;
  tooltip: React.ReactNode;
  tooltipContentProps?: Omit<
    React.ComponentProps<typeof TooltipPopup>,
    'children'
  >;
};

function IconButton(props: IconButtonProps) {
  const {
    icon,
    iconProps,
    tooltip,
    tooltipContentProps,
    'aria-label': ariaLabel,
    className,
    ...buttonProps
  } = props;

  const resolvedAriaLabel =
    ariaLabel ?? (typeof tooltip === 'string' ? tooltip : undefined);
  const resolvedIconProps: Partial<IconProps> = {
    weight: 'regular',
    ...iconProps
  };

  const useOverlayTooltip =
    tooltip != null &&
    tooltip !== false &&
    !(typeof tooltip === 'string' && tooltip.length === 0);

  const buttonClassName = cn(
    props.variant === 'success' &&
      'border-transparent hover:border-transparent active:border-transparent',
    className
  );

  const button = (
    <Button
      {...buttonProps}
      aria-label={resolvedAriaLabel}
      className={buttonClassName}
      prefixIcon={icon}
      prefixIconProps={resolvedIconProps}
    />
  );

  if (!useOverlayTooltip) {
    return button;
  }

  return (
    <Tooltip>
      <TooltipTrigger render={button} />
      <TooltipPopup {...tooltipContentProps}>{tooltip}</TooltipPopup>
    </Tooltip>
  );
}

export { IconButton };
