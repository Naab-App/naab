import * as React from 'react';
import type { Icon, IconProps } from '@phosphor-icons/react';
import { Button, type ButtonProps } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';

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
  const resolvedIconProps: Partial<IconProps> = {
    weight: 'regular',
    ...iconProps
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              {...buttonProps}
              aria-label={resolvedAriaLabel}
              prefixIcon={icon}
              prefixIconProps={resolvedIconProps}
            />
          }
        />
        <TooltipContent {...tooltipContentProps}>{tooltip}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export { IconButton };
