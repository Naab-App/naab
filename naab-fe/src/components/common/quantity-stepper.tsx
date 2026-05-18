import * as React from 'react';
import { MinusIcon, PlusIcon } from '@phosphor-icons/react';
import { type VariantProps, cva } from 'class-variance-authority';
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

interface StepperRepeatButtonOptions {
  disabled: boolean;
  direction: -1 | 1;
  boundary: number;
  step: number;
  longPressDelayMs: number;
  longPressIntervalMs: number;
  valueRef: { current: number };
  handleChangeRef: { current: (value: number) => void };
}

function useStepperRepeatButton(options: StepperRepeatButtonOptions) {
  const {
    disabled,
    direction,
    boundary,
    step,
    longPressDelayMs,
    longPressIntervalMs,
    valueRef,
    handleChangeRef
  } = options;
  const holdTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const repeatIntervalRef = React.useRef<ReturnType<typeof setInterval> | null>(
    null
  );
  const suppressClickRef = React.useRef(false);
  const pointerSessionRef = React.useRef<AbortController | null>(null);

  const clearRepeatTimers = React.useCallback(() => {
    if (holdTimeoutRef.current !== null) {
      clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
    if (repeatIntervalRef.current !== null) {
      clearInterval(repeatIntervalRef.current);
      repeatIntervalRef.current = null;
    }
  }, []);

  React.useEffect(() => {
    return () => {
      pointerSessionRef.current?.abort();
      clearRepeatTimers();
    };
  }, [clearRepeatTimers]);

  const stepOnce = React.useCallback(() => {
    handleChangeRef.current(valueRef.current + direction * step);
  }, [direction, handleChangeRef, step, valueRef]);

  const onPointerDown = React.useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      if (disabled) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pointerSessionRef.current?.abort();
      clearRepeatTimers();
      suppressClickRef.current = false;

      const pointerId = e.pointerId;
      const ac = new AbortController();
      pointerSessionRef.current = ac;
      const onGlobalPointerEnd = (ev: PointerEvent) => {
        if (ev.pointerId !== pointerId) return;
        clearRepeatTimers();
        pointerSessionRef.current = null;
        ac.abort();
      };

      window.addEventListener('pointerup', onGlobalPointerEnd, {
        signal: ac.signal
      });
      window.addEventListener('pointercancel', onGlobalPointerEnd, {
        signal: ac.signal
      });

      holdTimeoutRef.current = setTimeout(() => {
        holdTimeoutRef.current = null;
        suppressClickRef.current = true;
        const tick = () => {
          const value = valueRef.current;
          const isAtBoundary =
            direction < 0 ? value <= boundary : value >= boundary;
          if (isAtBoundary) {
            if (repeatIntervalRef.current !== null) {
              clearInterval(repeatIntervalRef.current);
              repeatIntervalRef.current = null;
            }

            return;
          }
          stepOnce();
        };
        tick();
        repeatIntervalRef.current = setInterval(tick, longPressIntervalMs);
      }, longPressDelayMs);
    },
    [
      boundary,
      clearRepeatTimers,
      direction,
      disabled,
      longPressDelayMs,
      longPressIntervalMs,
      stepOnce,
      valueRef
    ]
  );

  const onClick = React.useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      if (suppressClickRef.current) {
        suppressClickRef.current = false;
        e.preventDefault();

        return;
      }
      stepOnce();
    },
    [stepOnce]
  );

  return { onClick, onPointerDown };
}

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
    dir,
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

  const isDecrementDisabled = disabled || currentValue <= min;
  const isIncrementDisabled = disabled || currentValue >= max;

  const valueRef = React.useRef(currentValue);
  valueRef.current = currentValue;

  const handleChangeRef = React.useRef(handleChange);
  handleChangeRef.current = handleChange;

  const decrementButton = useStepperRepeatButton({
    disabled: isDecrementDisabled,
    direction: -1,
    boundary: min,
    step,
    longPressDelayMs,
    longPressIntervalMs,
    valueRef,
    handleChangeRef
  });
  const incrementButton = useStepperRepeatButton({
    disabled: isIncrementDisabled,
    direction: 1,
    boundary: max,
    step,
    longPressDelayMs,
    longPressIntervalMs,
    valueRef,
    handleChangeRef
  });

  const applyParsedInputValue = React.useCallback(
    (value: string) => {
      const parsed = parseFloat(value);
      if (Number.isNaN(parsed)) return false;

      handleChange(Math.min(parsed, 9999));

      return true;
    },
    [handleChange]
  );

  const handleInputChange = React.useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      if (value.length <= 4) {
        setInputValue(value);
        applyParsedInputValue(value);
      }
    },
    [applyParsedInputValue]
  );

  const commitValue = React.useCallback(() => {
    setIsEditing(false);
    if (!applyParsedInputValue(inputValue)) {
      setInputValue(String(currentValue));
    }
  }, [inputValue, applyParsedInputValue, currentValue]);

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
      dir={dir}
      {...divProps}
    >
      <button
        type="button"
        className={stepperButtonVariants({ size })}
        onClick={decrementButton.onClick}
        onPointerDown={decrementButton.onPointerDown}
        disabled={isDecrementDisabled}
      >
        <MinusIcon className={stepperIconVariants({ size })} weight="bold" />
      </button>
      <div className="relative inline-flex items-center min-w-5" dir="ltr">
        <span
          className={cn(
            stepperValueVariants({ size }),
            'invisible whitespace-pre'
          )}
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
        />
      </div>
      <button
        type="button"
        className={stepperButtonVariants({ size })}
        onClick={incrementButton.onClick}
        onPointerDown={incrementButton.onPointerDown}
        disabled={isIncrementDisabled}
      >
        <PlusIcon className={stepperIconVariants({ size })} weight="bold" />
      </button>
    </div>
  );
}

export { QuantityStepper, quantityStepperVariants };
