import * as React from 'react';
import type { Icon, IconProps } from '@phosphor-icons/react';
import { Button, type ButtonProps } from '@/components/ui/button';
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
  tooltipContentProps?: Record<string, unknown>;
};

function IconButton(props: IconButtonProps) {
  const {
    icon,
    iconProps,
    tooltip,
    tooltipContentProps: _tooltipContentProps,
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

  const titleAttr =
    typeof tooltip === 'string'
      ? tooltip
      : typeof tooltip === 'number'
        ? String(tooltip)
        : undefined;

  return (
    <Button
      {...buttonProps}
      aria-label={resolvedAriaLabel}
      title={titleAttr}
      className={cn(
        props.variant === 'success' &&
          'border-transparent hover:border-transparent active:border-transparent',
        className
      )}
      prefixIcon={icon}
      prefixIconProps={resolvedIconProps}
    />
  );
}

export { IconButton };
