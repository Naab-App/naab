import * as React from 'react';
import { MinusIcon, PlusIcon } from '@phosphor-icons/react';
import { type VariantProps, cva } from 'class-variance-authority';
import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/common/cn';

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
  'text-center font-medium text-text-primary tabular-nums',
  {
    variants: {
      size: {
        sm: 'text-sm',
        md: 'text-sm',
        lg: 'text-base'
      }
    },
    defaultVariants: {
      size: 'md'
    }
  }
);

export interface QuantityStepperProps
  extends
    Omit<React.ComponentProps<'div'>, 'onChange'>,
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
  const { t } = useTranslation();
  const {
    className,
    size,
    value: controlledValue,
    defaultValue = 1,
    min = 0,
    max = 9999,
    step = 1,
    disabled,
    onChange,
    ...divProps
  } = props;

  const [internalValue, setInternalValue] = React.useState(defaultValue);
  const isControlled = controlledValue !== undefined;
  const currentValue = isControlled ? controlledValue : internalValue;

  const [inputValue, setInputValue] = React.useState(String(currentValue));
  const [isEditing, setIsEditing] = React.useState(false);

  React.useEffect(() => {
    if (!isEditing) {
      setInputValue(String(currentValue));
    }
  }, [currentValue, isEditing]);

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

  const handleInputChange = React.useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      if (value.length <= 4) {
        setInputValue(value);
        const parsed = parseFloat(value);
        if (!Number.isNaN(parsed)) {
          const clampedToMax = Math.min(parsed, 9999);
          handleChange(clampedToMax);
        }
      }
    },
    [handleChange]
  );

  const commitValue = React.useCallback(() => {
    setIsEditing(false);
    const parsed = parseFloat(inputValue);
    if (!Number.isNaN(parsed)) {
      const clampedToMax = Math.min(parsed, 9999);
      handleChange(clampedToMax);
    } else {
      setInputValue(String(currentValue));
    }
  }, [inputValue, handleChange, currentValue]);

  const handleInputBlur = React.useCallback(() => {
    commitValue();
  }, [commitValue]);

  const handleInputFocus = React.useCallback(() => {
    setIsEditing(true);
  }, []);

  const handleKeyDown = React.useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        e.currentTarget.blur();
      } else if (e.key === 'Escape') {
        setInputValue(String(currentValue));
        setIsEditing(false);
        e.currentTarget.blur();
      }
    },
    [currentValue]
  );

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
        onMouseDown={handleDecrement}
        disabled={isDecrementDisabled}
        aria-label={t('common.tooltips.decreaseQuantity')}
      >
        <MinusIcon className={stepperIconVariants({ size })} weight="bold" />
      </button>
      <div className="relative inline-flex items-center min-w-5">
        <span
          className={cn(
            stepperValueVariants({ size }),
            'invisible whitespace-pre'
          )}
          aria-hidden="true"
        >
          {inputValue || '0'}
        </span>
        <input
          type="text"
          inputMode="numeric"
          maxLength={4}
          value={inputValue}
          onChange={handleInputChange}
          onBlur={handleInputBlur}
          onFocus={handleInputFocus}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          className={cn(
            stepperValueVariants({ size }),
            'absolute inset-0 w-full bg-transparent border-none outline-none p-0 m-0'
          )}
          aria-label={t('common.tooltips.quantity')}
        />
      </div>
      <button
        type="button"
        className={stepperButtonVariants({ size })}
        onMouseDown={handleIncrement}
        disabled={isIncrementDisabled}
        aria-label={t('common.tooltips.increaseQuantity')}
      >
        <PlusIcon className={stepperIconVariants({ size })} weight="bold" />
      </button>
    </div>
  );
}

export { QuantityStepper, quantityStepperVariants };
