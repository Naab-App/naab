import type * as React from 'react';
import { CheckIcon, MinusIcon } from '@phosphor-icons/react';
import { type VariantProps, cva } from 'class-variance-authority';
import { Checkbox as CheckboxPrimitive } from 'radix-ui';
import { cn } from '@/utils/common/cn';
import { hapticFromPointerEvent } from '@/utils/common/haptics';

const checkboxVariants = cva(
  'peer shrink-0 rounded-sm border border-border-default bg-background-base transition-colors data-[state=checked]:border-primary data-[state=checked]:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer [&_svg]:shrink-0',
  {
    variants: {
      size: {
        default: 'h-4 w-4 [&_svg]:size-3.5',
        lg: 'h-5 w-5 rounded [&_svg]:size-4'
      }
    },
    defaultVariants: {
      size: 'default'
    }
  }
);

interface CheckboxProps
  extends
    React.ComponentProps<typeof CheckboxPrimitive.Root>,
    VariantProps<typeof checkboxVariants> {}

function Checkbox(props: CheckboxProps) {
  const { className, size, onPointerDown, ...rootProps } = props;
  const Icon =
    rootProps.checked === 'indeterminate' ? MinusIcon : CheckIcon;

  return (
    <CheckboxPrimitive.Root
      className={cn(checkboxVariants({ size }), className)}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        if (!event.defaultPrevented) {
          hapticFromPointerEvent(event);
        }
      }}
      {...rootProps}
    >
      <CheckboxPrimitive.Indicator className="flex items-center justify-center text-primary-foreground">
        <Icon weight="bold" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox };
