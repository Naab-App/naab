import { type ComponentType, useEffect, useRef } from 'react';

import { cn } from '@/utils/common';

export interface CardSelectOption<T extends string> {
  value: T;
  label: string;
  icon?: ComponentType<{ className?: string }>;
}

export interface CardSelectProps<T extends string> {
  options: CardSelectOption<T>[];
  value?: T | null;
  defaultValue?: T;
  onChange?: (value: T) => void;
  disabled?: boolean;
  className?: string;
  error?: boolean;
}

export function CardSelect<T extends string>(props: CardSelectProps<T>) {
  const appliedDefaultValueRef = useRef<T | null>(null);

  const currentValue = props.value ?? props.defaultValue ?? null;

  useEffect(() => {
    if (props.defaultValue == null) {
      appliedDefaultValueRef.current = null;
      return;
    }

    if (props.value != null) {
      appliedDefaultValueRef.current = null;
      return;
    }

    if (!props.onChange) return;

    if (appliedDefaultValueRef.current === props.defaultValue) return;

    appliedDefaultValueRef.current = props.defaultValue;
    props.onChange(props.defaultValue);
  }, [props.defaultValue, props.onChange, props.value]);

  const handleSelect = (value: T) => {
    if (props.disabled) return;
    props.onChange?.(value);
  };

  return (
    <div className={cn('flex gap-3', props.className)}>
      {props.options.map((option) => {
        const isSelected = currentValue === option.value;
        const Icon = option.icon;

        return (
          <button
            key={option.value}
            type="button"
            disabled={props.disabled}
            onClick={() => handleSelect(option.value)}
            className={cn(
              'flex-1 cursor-pointer flex items-center justify-center gap-1 h-10 px-4 rounded-lg border transition-all duration-150',
              'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
              isSelected
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-border-default hover:border-border-dark text-muted-foreground hover:text-foreground',
              props.error && currentValue == null && 'border-error',
              props.disabled && 'opacity-50 cursor-not-allowed'
            )}
          >
            {Icon && (
              <Icon
                className={cn(
                  'size-5 transition-colors',
                  isSelected ? 'text-primary' : 'text-muted-foreground'
                )}
              />
            )}
            <span className="text-sm font-medium">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
