import type * as React from 'react';
import { CircleIcon } from '@phosphor-icons/react';
import { RadioGroup as RadioGroupPrimitive } from 'radix-ui';
import { cn } from '@/utils/common/cn';

function RadioGroup(
  props: React.ComponentProps<typeof RadioGroupPrimitive.Root>
) {
  const { className, ...radioGroupProps } = props;

  return (
    <RadioGroupPrimitive.Root
      data-slot="radio-group"
      className={cn('grid gap-3', className)}
      {...radioGroupProps}
    />
  );
}

function RadioGroupItem(
  props: React.ComponentProps<typeof RadioGroupPrimitive.Item>
) {
  const { className, ...radioGroupItemProps } = props;

  return (
    <RadioGroupPrimitive.Item
      data-slot="radio-group-item"
      className={cn(
        'border-input text-primary focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:bg-input/30 aspect-square size-4 shrink-0 rounded-full border shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...radioGroupItemProps}
    >
      <RadioGroupPrimitive.Indicator
        data-slot="radio-group-indicator"
        className="relative flex items-center justify-center"
      >
        <CircleIcon
          weight="fill"
          className="text-primary absolute top-1/2 left-1/2 size-2 -translate-x-1/2 -translate-y-1/2"
        />
      </RadioGroupPrimitive.Indicator>
    </RadioGroupPrimitive.Item>
  );
}

export { RadioGroup, RadioGroupItem };
