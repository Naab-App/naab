import type * as React from 'react';
import { type VariantProps, cva } from 'class-variance-authority';
import { Slot as SlotPrimitive } from 'radix-ui';
import { cn } from '@/utils/common/cn';

const Slot = SlotPrimitive.Root;

const badgeVariants = cva(
  'inline-flex items-center justify-center rounded-md border font-medium w-fit whitespace-nowrap shrink-0 [&>svg]:pointer-events-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] data-[invalid]:ring-destructive/20 dark:data-[invalid]:ring-destructive/40 data-[invalid]:border-destructive transition-[color,box-shadow] overflow-hidden',
  {
    variants: {
      variant: {
        default: 'border-primary/30 bg-primary-light text-primary',
        info: 'border-primary/30 bg-primary-light text-primary',
        secondary:
          'border-secondary-foreground/20 bg-secondary text-secondary-foreground',
        destructive: 'border-error/30 bg-error-bg text-error',
        error: 'border-error/30 bg-error-bg text-error',
        outline: 'border-border-default bg-background-base text-text-secondary',
        success: 'border-success/30 bg-success-bg text-success',
        warning: 'border-warning/30 bg-warning-bg text-warning',
        purple: 'border-purple/30 bg-purple-bg text-purple'
      },
      size: {
        sm: 'h-4 px-1.5 py-0 text-[10px] gap-0.5 [&>svg]:size-2.5',
        default: 'px-2 py-0.5 text-xs gap-1 [&>svg]:size-3',
        lg: 'h-7 px-2.5 py-1 text-sm gap-1.5 [&>svg]:size-3.5'
      }
    },
    defaultVariants: {
      variant: 'default',
      size: 'default'
    }
  }
);

interface BadgeProps
  extends React.ComponentProps<'span'>, VariantProps<typeof badgeVariants> {
  asChild?: boolean;
  icon?: React.ReactNode;
}

function Badge(props: BadgeProps) {
  const {
    className,
    variant,
    size,
    asChild = false,
    icon,
    children,
    ...restProps
  } = props;
  const Comp = asChild ? Slot : 'span';

  return (
    <Comp
      data-slot="badge"
      className={cn(badgeVariants({ variant, size }), className)}
      {...(restProps as React.ComponentPropsWithoutRef<typeof Comp>)}
    >
      {icon}
      {children}
    </Comp>
  );
}

export { Badge, badgeVariants };
export type { BadgeProps };
