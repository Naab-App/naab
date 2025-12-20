import * as React from 'react';

import { type Icon, type IconProps } from '@phosphor-icons/react';
import { type VariantProps, cva } from 'class-variance-authority';

import LoadingSpinner, {
  type LoadingSpinnerProps
} from '../common/loading-spinner';
import { cn } from '@/utils/common';

const buttonVariants = cva(
  'relative flex full-center gap-x-2 group rounded-lg outline-none focus-visible:ring-0.4 cursor-pointer transition-all border border-transparent duration-300',
  {
    variants: {
      variant: {
        default:
          'bg-background-base hover:bg-background-surface active:bg-background-elevated focus-visible:bg-background-surface focus-visible:ring-border-default/50',
        primary:
          'text-text-inverted bg-primary hover:bg-primary-hover active:bg-primary-active focus-visible:bg-primary-active/70 border-primary',
        secondary:
          'text-secondary-foreground bg-secondary hover:bg-secondary-hover active:bg-secondary-active focus-visible:bg-secondary-active/70 border-secondary',
        outline:
          'bg-background-base hover:bg-background-surface active:bg-background-elevated focus-visible:bg-background-surface border-border-default',
        ghost:
          'hover:text-secondary-foreground hover:bg-secondary focus-visible:bg-secondary-hover active:bg-secondary-active',
        link: 'hover:text-secondary-foreground justify-start w-fit gap-x-1',
        pagination:
          'text-text-secondary bg-background-surface hover:bg-background-elevated border-border-default text-sm font-medium min-w-10 h-10',
        paginationActive:
          'text-primary bg-secondary hover:bg-secondary-hover border-primary/30 text-sm font-medium min-w-10 h-10'
      },
      size: {
        equal: 'p-2 text-sm font-medium',
        md: 'h-10 0 px-2.5',
        lg: 'py-2 px-4 text-sm h-9',
        lgp: 'py-2 px-4 text-sm h-10',
        xl: 'py-2 px-4 text-sm h-11',
        '2xl': 'py-3 px-4 text-base h-12 font-medium',
        link: 'p-0 text-base'
      },
      disabled: {
        true: 'opacity-50 pointer-events-none'
      },
      roundness: {
        default: 'rounded-lg',
        full: 'rounded-full'
      }
    },
    defaultVariants: {
      variant: 'default',
      size: 'lg',
      roundness: 'default'
    }
  }
);

const DEFAULT_ICON_PROPS: IconProps = {
  weight: 'duotone',
  className: 'size-5 flex-shrink-0'
};

export type ButtonProps = React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    suffixIcon?: Icon | React.ReactNode;
    prefixIcon?: Icon | React.ReactNode;
    prefixIconProps?: Partial<IconProps>;
    suffixIconProps?: Partial<IconProps>;
    loading?: boolean;
    loadingProps?: Partial<LoadingSpinnerProps>;
  };

function Button({
  className,
  variant,
  size,
  roundness,
  suffixIcon,
  prefixIcon,
  prefixIconProps,
  suffixIconProps,
  disabled,
  loading,
  loadingProps,
  children,
  ...buttonProps
}: ButtonProps) {
  const renderIcon = (
    icon: Icon | React.ReactNode,
    iconProps?: Partial<IconProps>
  ) => {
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
  };

  const { className: loadingClassName, ...restLoadingProps } =
    loadingProps ?? {};

  return (
    <button
      data-slot="button"
      className={cn(
        buttonVariants({
          variant,
          size,
          roundness,
          disabled
        }),
        className
      )}
      {...buttonProps}
    >
      {prefixIcon && renderIcon(prefixIcon, prefixIconProps)}
      {children}
      {suffixIcon && renderIcon(suffixIcon, suffixIconProps)}
      <span
        aria-hidden="true"
        className={cn(
          'absolute inset-0 flex items-center justify-center rounded-[inherit] bg-black/40 transition-opacity duration-200',
          loading ? 'opacity-100' : 'opacity-0'
        )}
      >
        <LoadingSpinner
          className={cn('pointer-events-none', loadingClassName)}
          size="xxs"
          removePadding
          {...restLoadingProps}
        />
      </span>
    </button>
  );
}

export { Button, buttonVariants };
