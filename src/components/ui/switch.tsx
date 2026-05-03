import * as React from 'react';
import { Switch as SwitchPrimitive } from 'radix-ui';
import { cn } from '@/utils/common/cn';
import { hapticFromPointerEvent } from '@/utils/common/haptics';

export type SwitchProps = React.ComponentPropsWithoutRef<
  typeof SwitchPrimitive.Root
>;

const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitive.Root>,
  SwitchProps
>((props, ref) => {
  const { className, onPointerDown, ...rest } = props;

  return (
    <SwitchPrimitive.Root
      ref={ref}
      className={cn(
        'peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-transparent bg-background-elevated transition-colors',
        'data-[state=checked]:border-primary/25 data-[state=checked]:bg-primary',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35',
        'disabled:cursor-not-allowed disabled:opacity-40',
        className
      )}
      onPointerDown={(e) => {
        onPointerDown?.(e);
        if (!e.defaultPrevented) {
          hapticFromPointerEvent(e);
        }
      }}
      {...rest}
    >
      <SwitchPrimitive.Thumb
        className={cn(
          'pointer-events-none block size-5 rounded-full bg-background-base shadow-sm ring-0 transition-transform',
          'data-[state=unchecked]:translate-x-0.5',
          'data-[state=checked]:translate-x-[1.375rem]',
          'rtl:data-[state=unchecked]:-translate-x-0.5',
          'rtl:data-[state=checked]:-translate-x-[1.375rem]'
        )}
      />
    </SwitchPrimitive.Root>
  );
});
Switch.displayName = SwitchPrimitive.Root.displayName;

export { Switch };
