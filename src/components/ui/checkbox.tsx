import * as React from 'react';
import { CheckIcon, MinusIcon } from '@phosphor-icons/react';
import { type VariantProps, cva } from 'class-variance-authority';
import { Checkbox as CheckboxPrimitive } from 'radix-ui';
import { cn } from '@/utils/common/cn';
import { hapticFromPointerEvent } from '@/utils/common/haptics';

const checkboxVariants = cva(
  'peer shrink-0 rounded-sm border border-border-default bg-background-base transition-colors data-[state=checked]:border-primary data-[state=checked]:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer',
  {
    variants: {
      size: {
        default: 'h-4 w-4',
        lg: 'h-5 w-5 rounded',
        xl: 'h-6 w-6 rounded-md'
      }
    },
    defaultVariants: {
      size: 'default'
    }
  }
);

const checkIconVariants = cva('', {
  variants: {
    size: {
      default: 'size-3.5',
      lg: 'size-4',
      xl: 'size-5'
    }
  },
  defaultVariants: {
    size: 'default'
  }
});

export interface CheckboxProps
  extends
    React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>,
    VariantProps<typeof checkboxVariants> {}

const Checkbox = React.forwardRef<
  React.ElementRef<typeof CheckboxPrimitive.Root>,
  CheckboxProps
>(({ className, size, onPointerDown, ...props }, ref) => {
  const Icon = props.checked === 'indeterminate' ? MinusIcon : CheckIcon;

  return (
    <CheckboxPrimitive.Root
      ref={ref}
      className={cn(checkboxVariants({ size }), className)}
      onPointerDown={(e) => {
        onPointerDown?.(e);
        if (!e.defaultPrevented) {
          hapticFromPointerEvent(e);
        }
      }}
      {...props}
    >
      <CheckboxPrimitive.Indicator className="flex items-center justify-center text-primary-foreground">
        <Icon className={checkIconVariants({ size })} weight="bold" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
});
Checkbox.displayName = CheckboxPrimitive.Root.displayName;

export { Checkbox, checkboxVariants };
