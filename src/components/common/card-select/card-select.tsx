import { type ComponentType, useEffect, useRef } from 'react';

import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/utils/common';

const cardSelectItemVariants = cva(
  'flex-1 cursor-pointer flex items-center justify-center gap-1 h-10 px-4 rounded-lg border transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
  {
    variants: {
      variant: {
        default: '',
        danger: ''
      },
      selected: {
        true: '',
        false:
          'border-border-default hover:border-border-dark text-muted-foreground hover:text-foreground'
      },
      disabled: {
        true: 'opacity-50 cursor-not-allowed',
        false: ''
      },
      hasError: {
        true: '',
        false: ''
      }
    },
    compoundVariants: [
      {
        variant: 'default',
        selected: true,
        class:
          'border-primary bg-primary/10 text-primary focus-visible:ring-primary'
      },
      {
        variant: 'default',
        selected: false,
        class: 'focus-visible:ring-primary'
      },
      {
        variant: 'danger',
        selected: true,
        class:
          'border-error bg-error/10 text-error focus-visible:ring-error'
      },
      {
        variant: 'danger',
        selected: false,
        class: 'focus-visible:ring-error'
      },
      {
        hasError: true,
        selected: false,
        class: 'border-error'
      }
    ],
    defaultVariants: {
      variant: 'default',
      selected: false,
      disabled: false,
      hasError: false
    }
  }
);

const cardSelectIconVariants = cva('size-5 transition-colors', {
  variants: {
    variant: {
      default: '',
      danger: ''
    },
    selected: {
      true: '',
      false: 'text-muted-foreground'
    }
  },
  compoundVariants: [
    {
      variant: 'default',
      selected: true,
      class: 'text-primary'
    },
    {
      variant: 'danger',
      selected: true,
      class: 'text-error'
    }
  ],
  defaultVariants: {
    variant: 'default',
    selected: false
  }
});

export interface CardSelectOption<T extends string> {
  value: T;
  label: string;
  icon?: ComponentType<{ className?: string }>;
  variant?: VariantProps<typeof cardSelectItemVariants>['variant'];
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

  const { value, defaultValue, onChange } = props;
  const currentValue = value ?? defaultValue ?? null;

  useEffect(() => {
    if (defaultValue == null) {
      appliedDefaultValueRef.current = null;
      return;
    }

    if (value != null) {
      appliedDefaultValueRef.current = null;
      return;
    }

    if (!onChange) return;

    if (appliedDefaultValueRef.current === defaultValue) return;

    appliedDefaultValueRef.current = defaultValue;
    onChange(defaultValue);
  }, [defaultValue, onChange, value]);

  const handleSelect = (value: T) => {
    if (props.disabled) return;
    props.onChange?.(value);
  };

  return (
    <div className={cn('flex gap-3', props.className)}>
      {props.options.map((option) => {
        const isSelected = currentValue === option.value;
        const Icon = option.icon;
        const optionVariant = option.variant ?? 'default';

        return (
          <button
            key={option.value}
            type="button"
            disabled={props.disabled}
            onClick={() => handleSelect(option.value)}
            className={cn(
              cardSelectItemVariants({
                variant: optionVariant,
                selected: isSelected,
                disabled: props.disabled,
                hasError: props.error && currentValue == null
              })
            )}
          >
            {Icon && (
              <Icon
                className={cn(
                  cardSelectIconVariants({
                    variant: optionVariant,
                    selected: isSelected
                  })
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
