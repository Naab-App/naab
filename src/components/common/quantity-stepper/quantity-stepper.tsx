import * as React from 'react';

import { MinusIcon, PlusIcon } from '@phosphor-icons/react';
import { type VariantProps, cva } from 'class-variance-authority';

import { cn } from '@/utils/common';

const quantityStepperVariants = cva(
  'inline-flex items-center border border-border rounded-lg bg-background',
  {
    variants: {
      size: {
        sm: 'gap-x-1.5 p-1',
        md: 'gap-x-2 p-1.5',
        lg: 'gap-x-2.5 p-2'
      }
    },
    defaultVariants: {
      size: 'md'
    }
  }
);

const stepperButtonVariants = cva(
  'flex items-center justify-center shrink-0 rounded-md bg-secondary/70 transition-colors duration-100 cursor-pointer hover:bg-secondary active:bg-secondary/90 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-secondary/70',
  {
    variants: {
      size: {
        sm: 'size-6',
        md: 'size-7',
        lg: 'size-8'
      }
    },
    defaultVariants: {
      size: 'md'
    }
  }
);

const stepperIconVariants = cva('shrink-0 text-secondary-foreground', {
  variants: {
    size: {
      sm: 'size-3.5',
      md: 'size-4',
      lg: 'size-4.5'
    }
  },
  defaultVariants: {
    size: 'md'
  }
});

const stepperValueVariants = cva(
  'text-center font-medium text-text-primary tabular-nums select-none',
  {
    variants: {
      size: {
        sm: 'text-sm min-w-5',
        md: 'text-sm min-w-6',
        lg: 'text-base min-w-7'
      }
    },
    defaultVariants: {
      size: 'md'
    }
  }
);

export interface QuantityStepperProps
  extends Omit<React.ComponentProps<'div'>, 'onChange'>,
  VariantProps<typeof quantityStepperVariants> {
  value?: number;
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  onChange?: (value: number) => void;
}

function QuantityStepper(props: QuantityStepperProps) {
  const {
    className,
    size,
    value: controlledValue,
    defaultValue = 1,
    min = 0,
    max = Infinity,
    step = 1,
    disabled,
    onChange,
    ...divProps
  } = props;

  const [internalValue, setInternalValue] = React.useState(defaultValue);
  const isControlled = controlledValue !== undefined;
  const currentValue = isControlled ? controlledValue : internalValue;

  const handleChange = React.useCallback(
    (newValue: number) => {
      const clampedValue = Math.min(Math.max(newValue, min), max);
      if (!isControlled) {
        setInternalValue(clampedValue);
      }
      onChange?.(clampedValue);
    },
    [isControlled, min, max, onChange]
  );

  const handleDecrement = React.useCallback(() => {
    handleChange(currentValue - step);
  }, [currentValue, step, handleChange]);

  const handleIncrement = React.useCallback(() => {
    handleChange(currentValue + step);
  }, [currentValue, step, handleChange]);

  const isDecrementDisabled = disabled || currentValue <= min;
  const isIncrementDisabled = disabled || currentValue >= max;

  return (
    <div
      className={cn(quantityStepperVariants({ size }), className)}
      {...divProps}
    >
      <button
        type="button"
        className={stepperButtonVariants({ size })}
        onClick={handleDecrement}
        disabled={isDecrementDisabled}
        aria-label="Decrease quantity"
      >
        <MinusIcon className={stepperIconVariants({ size })} weight="bold" />
      </button>
      <span className={stepperValueVariants({ size })}>{currentValue}</span>
      <button
        type="button"
        className={stepperButtonVariants({ size })}
        onClick={handleIncrement}
        disabled={isIncrementDisabled}
        aria-label="Increase quantity"
      >
        <PlusIcon className={stepperIconVariants({ size })} weight="bold" />
      </button>
    </div>
  );
}

export { QuantityStepper, quantityStepperVariants };
