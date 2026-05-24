import * as React from 'react';
import { MinusIcon, PlusIcon } from '@phosphor-icons/react';
import { type VariantProps, cva } from 'class-variance-authority';
import { cn } from '@/utils/common/cn';

const LONG_PRESS_DELAY_MS = 300;
const LONG_PRESS_INTERVAL_MS = 100;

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
    defaultVariants: { size: 'md' }
  }
);

const stepperButtonVariants = cva(
  'flex touch-manipulation select-none items-center justify-center shrink-0 rounded-md bg-secondary/70 transition-colors duration-100 cursor-pointer hover:bg-secondary active:bg-secondary/90 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-secondary/70',
  {
    variants: {
      size: { sm: 'size-6', md: 'size-7', lg: 'size-8' }
    },
    defaultVariants: { size: 'md' }
  }
);

const stepperIconClassName = {
  sm: 'size-3.5',
  md: 'size-4',
  lg: 'size-4.5'
} as const;

const stepperValueClassName = {
  sm: 'text-sm',
  md: 'text-sm',
  lg: 'text-base'
} as const;

function useStepperRepeatButton(options: {
  disabled: boolean;
  direction: -1 | 1;
  boundary: number;
  step: number;
  valueRef: React.RefObject<number>;
  handleChangeRef: React.RefObject<(value: number) => void>;
}) {
  const holdTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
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
    options.handleChangeRef.current(
      options.valueRef.current + options.direction * options.step
    );
  }, [options.direction, options.handleChangeRef, options.step, options.valueRef]);

  const onPointerDown = React.useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      if (options.disabled) return;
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
          const value = options.valueRef.current;
          const atBoundary =
            options.direction < 0
              ? value <= options.boundary
              : value >= options.boundary;
          if (atBoundary) {
            clearRepeatTimers();

            return;
          }
          stepOnce();
        };

        tick();
        repeatIntervalRef.current = setInterval(tick, LONG_PRESS_INTERVAL_MS);
      }, LONG_PRESS_DELAY_MS);
    },
    [
      clearRepeatTimers,
      options.boundary,
      options.direction,
      options.disabled,
      options.valueRef,
      stepOnce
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

interface QuantityStepperProps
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

function parseQuantityInput(raw: string): number | null {
  if (!raw.trim()) return null;
  const parsed = Number.parseInt(raw, 10);

  return Number.isNaN(parsed) ? null : parsed;
}

function QuantityStepper(props: QuantityStepperProps) {
  const size = props.size ?? 'md';
  const defaultValue = props.defaultValue ?? 1;
  const min = props.min ?? 0;
  const max = props.max ?? 9999;
  const step = props.step ?? 1;

  const [internalValue, setInternalValue] = React.useState(defaultValue);
  const isControlled = props.value !== undefined;
  const currentValue = isControlled ? props.value : internalValue;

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
      props.onChange?.(clampedValue);
    },
    [isControlled, max, min, props.onChange]
  );

  const isDecrementDisabled = props.disabled || currentValue <= min;
  const isIncrementDisabled = props.disabled || currentValue >= max;

  const valueRef = React.useRef(currentValue);
  valueRef.current = currentValue;

  const handleChangeRef = React.useRef(handleChange);
  handleChangeRef.current = handleChange;

  const repeatOptions = {
    step,
    valueRef,
    handleChangeRef
  };

  const decrementButton = useStepperRepeatButton({
    ...repeatOptions,
    disabled: isDecrementDisabled,
    direction: -1,
    boundary: min
  });
  const incrementButton = useStepperRepeatButton({
    ...repeatOptions,
    disabled: isIncrementDisabled,
    direction: 1,
    boundary: max
  });

  const applyInputValue = React.useCallback(
    (raw: string) => {
      const parsed = parseQuantityInput(raw);
      if (parsed === null) return false;
      handleChange(parsed);

      return true;
    },
    [handleChange]
  );

  const handleInputChange = React.useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      if (value.length > 4) return;
      setInputValue(value);
      applyInputValue(value);
    },
    [applyInputValue]
  );

  const handleInputBlur = React.useCallback(() => {
    setIsEditing(false);
    if (!applyInputValue(inputValue)) {
      setInputValue(String(currentValue));
    }
  }, [applyInputValue, currentValue, inputValue]);

  const handleInputFocus = React.useCallback(
    (e: React.FocusEvent<HTMLInputElement>) => {
      setIsEditing(true);
      e.currentTarget.select();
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

  const valueTextClassName = cn(
    'text-center font-medium text-text-primary tabular-nums',
    stepperValueClassName[size]
  );

  return (
    <div
      className={cn(quantityStepperVariants({ size }), props.className)}
      dir={props.dir}
    >
      <button
        type="button"
        className={stepperButtonVariants({ size })}
        onClick={decrementButton.onClick}
        onPointerDown={decrementButton.onPointerDown}
        disabled={isDecrementDisabled}
      >
        <MinusIcon
          className={cn(
            'shrink-0 text-secondary-foreground',
            stepperIconClassName[size]
          )}
          weight="bold"
        />
      </button>
      <div className="relative inline-flex items-center min-w-5" dir="ltr">
        <span className={cn(valueTextClassName, 'invisible whitespace-pre')}>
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
          disabled={props.disabled}
          className={cn(
            valueTextClassName,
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
        <PlusIcon
          className={cn(
            'shrink-0 text-secondary-foreground',
            stepperIconClassName[size]
          )}
          weight="bold"
        />
      </button>
    </div>
  );
}

export { QuantityStepper };
