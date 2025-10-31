import * as React from 'react';

import { type VariantProps, cva } from 'class-variance-authority';

import { cn } from '@/utils/common';

const buttonVariants = cva(
  'flex full-center gap-x-2 group rounded-lg outline-none focus-visible:ring-0.4 cursor-pointer transition-all border border-transparent duration-150',
  {
    variants: {
      variant: {
        default:
          'bg-background-base hover:bg-background-surface active:bg-background-elevated focus-visible:bg-background-surface focus-visible:ring-border-default/50',
        primary:
          'text-text-inverted bg-primary hover:bg-primary-hover active:bg-primary-active focus-visible:bg-primary-active/70 border-primary',
        outline:
          'bg-background-base hover:bg-background-surface active:bg-background-elevated focus-visible:bg-background-surface border-border-default shadow-xs',
        ghost:
          'hover:bg-background-elevated/80 active:bg-background-elevated/70 focus-visible:bg-background-surface focus-visible:border-border-subtle'
      },
      size: {
        equal: 'p-2 text-sm font-medium',
        lg: 'py-2 px-4 text-sm h-9',
        xl: 'py-2 px-4 text-sm h-10',
        '2xl': 'py-3 px-4 text-base h-12 font-medium'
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

export type ButtonProps = React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    suffixIcon?: React.ReactNode;
    prefixIcon?: React.ReactNode;
  };

function Button({
  className,
  variant,
  size,
  roundness,
  suffixIcon,
  prefixIcon,
  disabled,
  children,
  ...buttonProps
}: ButtonProps) {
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
      {prefixIcon && (
        <span className="shrink-0 transition-opacity duration-200">
          {prefixIcon}
        </span>
      )}
      {children}
      {suffixIcon && (
        <span className="shrink-0 transition-opacity duration-200">
          {suffixIcon}
        </span>
      )}
    </button>
  );
}

export { Button, buttonVariants };
