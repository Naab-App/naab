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
  'flex touch-manipulation select-none items-center justify-center shrink-0 rounded-md bg-secondary/70 transition-colors duration-100 cursor-pointer hover:bg-secondary active:bg-secondary/90 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-secondary/70',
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
  longPressDelayMs?: number;
  longPressIntervalMs?: number;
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
    longPressDelayMs = 300,
    longPressIntervalMs = 100,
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

  const isDecrementDisabled = disabled || currentValue <= min;
  const isIncrementDisabled = disabled || currentValue >= max;

  const valueRef = React.useRef(currentValue);
  valueRef.current = currentValue;

  const handleChangeRef = React.useRef(handleChange);
  handleChangeRef.current = handleChange;

  const decHoldTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const decRepeatIntervalRef = React.useRef<ReturnType<
    typeof setInterval
  > | null>(null);
  const decSuppressClickRef = React.useRef(false);
  const decPointerSessionRef = React.useRef<AbortController | null>(null);

  const incHoldTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const incRepeatIntervalRef = React.useRef<ReturnType<
    typeof setInterval
  > | null>(null);
  const incSuppressClickRef = React.useRef(false);
  const incPointerSessionRef = React.useRef<AbortController | null>(null);

  const clearDecRepeatTimers = React.useCallback(() => {
    if (decHoldTimeoutRef.current !== null) {
      clearTimeout(decHoldTimeoutRef.current);
      decHoldTimeoutRef.current = null;
    }
    if (decRepeatIntervalRef.current !== null) {
      clearInterval(decRepeatIntervalRef.current);
      decRepeatIntervalRef.current = null;
    }
  }, []);

  const clearIncRepeatTimers = React.useCallback(() => {
    if (incHoldTimeoutRef.current !== null) {
      clearTimeout(incHoldTimeoutRef.current);
      incHoldTimeoutRef.current = null;
    }
    if (incRepeatIntervalRef.current !== null) {
      clearInterval(incRepeatIntervalRef.current);
      incRepeatIntervalRef.current = null;
    }
  }, []);

  React.useEffect(() => {
    return () => {
      decPointerSessionRef.current?.abort();
      incPointerSessionRef.current?.abort();
      clearDecRepeatTimers();
      clearIncRepeatTimers();
    };
  }, [clearDecRepeatTimers, clearIncRepeatTimers]);

  const onDecPointerDown = React.useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      if (isDecrementDisabled) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      decPointerSessionRef.current?.abort();
      clearDecRepeatTimers();
      decSuppressClickRef.current = false;
      const pointerId = e.pointerId;
      const ac = new AbortController();
      decPointerSessionRef.current = ac;
      const onGlobalPointerEnd = (ev: PointerEvent) => {
        if (ev.pointerId !== pointerId) return;
        clearDecRepeatTimers();
        decPointerSessionRef.current = null;
        ac.abort();
      };
      window.addEventListener('pointerup', onGlobalPointerEnd, {
        signal: ac.signal
      });
      window.addEventListener('pointercancel', onGlobalPointerEnd, {
        signal: ac.signal
      });
      decHoldTimeoutRef.current = setTimeout(() => {
        decHoldTimeoutRef.current = null;
        decSuppressClickRef.current = true;
        const tick = () => {
          const v = valueRef.current;
          if (v <= min) {
            if (decRepeatIntervalRef.current !== null) {
              clearInterval(decRepeatIntervalRef.current);
              decRepeatIntervalRef.current = null;
            }

            return;
          }
          handleChangeRef.current(v - step);
        };
        tick();
        decRepeatIntervalRef.current = setInterval(
          tick,
          longPressIntervalMs
        );
      }, longPressDelayMs);
    },
    [
      isDecrementDisabled,
      min,
      step,
      longPressDelayMs,
      longPressIntervalMs,
      clearDecRepeatTimers
    ]
  );

  const onIncPointerDown = React.useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      if (isIncrementDisabled) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      incPointerSessionRef.current?.abort();
      clearIncRepeatTimers();
      incSuppressClickRef.current = false;
      const pointerId = e.pointerId;
      const ac = new AbortController();
      incPointerSessionRef.current = ac;
      const onGlobalPointerEnd = (ev: PointerEvent) => {
        if (ev.pointerId !== pointerId) return;
        clearIncRepeatTimers();
        incPointerSessionRef.current = null;
        ac.abort();
      };
      window.addEventListener('pointerup', onGlobalPointerEnd, {
        signal: ac.signal
      });
      window.addEventListener('pointercancel', onGlobalPointerEnd, {
        signal: ac.signal
      });
      incHoldTimeoutRef.current = setTimeout(() => {
        incHoldTimeoutRef.current = null;
        incSuppressClickRef.current = true;
        const tick = () => {
          const v = valueRef.current;
          if (v >= max) {
            if (incRepeatIntervalRef.current !== null) {
              clearInterval(incRepeatIntervalRef.current);
              incRepeatIntervalRef.current = null;
            }

            return;
          }
          handleChangeRef.current(v + step);
        };
        tick();
        incRepeatIntervalRef.current = setInterval(
          tick,
          longPressIntervalMs
        );
      }, longPressDelayMs);
    },
    [
      isIncrementDisabled,
      max,
      step,
      longPressDelayMs,
      longPressIntervalMs,
      clearIncRepeatTimers
    ]
  );

  const onDecClick = React.useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      if (decSuppressClickRef.current) {
        decSuppressClickRef.current = false;
        e.preventDefault();

        return;
      }
      handleDecrement();
    },
    [handleDecrement]
  );

  const onIncClick = React.useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      if (incSuppressClickRef.current) {
        incSuppressClickRef.current = false;
        e.preventDefault();

        return;
      }
      handleIncrement();
    },
    [handleIncrement]
  );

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

  const handleInputFocus = React.useCallback(
    (e: React.FocusEvent<HTMLInputElement>) => {
      setIsEditing(true);
      const input = e.currentTarget;
      input.select();
      queueMicrotask(() => {
        input.select();
      });
    },
    []
  );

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

  return (
    <div
      className={cn(quantityStepperVariants({ size }), className)}
      {...divProps}
    >
      <button
        type="button"
        className={stepperButtonVariants({ size })}
        onClick={onDecClick}
        onPointerDown={onDecPointerDown}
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
          data-autofocus-select-all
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
        onClick={onIncClick}
        onPointerDown={onIncPointerDown}
        disabled={isIncrementDisabled}
        aria-label={t('common.tooltips.increaseQuantity')}
      >
        <PlusIcon className={stepperIconVariants({ size })} weight="bold" />
      </button>
    </div>
  );
}

export { QuantityStepper, quantityStepperVariants };
