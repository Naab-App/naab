import * as React from 'react';
import type { Icon, IconProps } from '@phosphor-icons/react';
import { Button, type ButtonProps } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { cn } from '@/utils/common/cn';

const DEFAULT_ICON_PROPS: IconProps = {
  weight: 'duotone',
  className: 'size-5 shrink-0'
};

function renderIcon(
  icon: Icon | React.ReactNode,
  iconProps?: Partial<IconProps>
): React.ReactNode {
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
  tooltipContentProps?: React.ComponentProps<typeof TooltipContent>;
};

function IconButton(props: IconButtonProps) {
  const {
    icon,
    iconProps,
    tooltip,
    tooltipContentProps,
    'aria-label': ariaLabel,
    ...buttonProps
  } = props;

  const resolvedAriaLabel =
    ariaLabel ?? (typeof tooltip === 'string' ? tooltip : undefined);

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button {...buttonProps} aria-label={resolvedAriaLabel}>
              {renderIcon(icon, iconProps)}
            </Button>
          }
        />
        <TooltipContent {...tooltipContentProps}>{tooltip}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export { IconButton };
