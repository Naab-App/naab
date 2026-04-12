import {
  type ComponentPropsWithoutRef,
  type ComponentType,
  useEffect,
  useId,
  useRef
} from 'react';
import { type VariantProps, cva } from 'class-variance-authority';
import { cn } from '@/utils/common/cn';

const cardSelectItemVariants = cva(
  'relative flex-1 cursor-pointer flex items-center justify-center gap-1 h-10 px-4 rounded-lg border transition-[color,background-color,border-color] duration-150 outline-none',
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
          'border-primary bg-primary/10 text-primary has-[[type=radio]:focus-visible]:bg-primary-light-active'
      },
      {
        variant: 'default',
        selected: false,
        class:
          'has-[[type=radio]:focus-visible]:bg-muted has-[[type=radio]:focus-visible]:text-foreground'
      },
      {
        variant: 'danger',
        selected: true,
        class:
          'border-error bg-error-bg text-error has-[[type=radio]:focus-visible]:bg-[color-mix(in_oklab,var(--error-bg),black_8%)]'
      },
      {
        variant: 'danger',
        selected: false,
        class:
          'has-[[type=radio]:focus-visible]:bg-muted has-[[type=radio]:focus-visible]:text-foreground'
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

interface CardSelectOwnProps<T extends string> {
  options: CardSelectOption<T>[];
  value?: T | null;
  defaultValue?: T;
  onChange?: (value: T) => void;
  disabled?: boolean;
  className?: string;
  error?: boolean;
}

export type CardSelectProps<T extends string> = CardSelectOwnProps<T> &
  Omit<ComponentPropsWithoutRef<'fieldset'>, 'onChange' | 'children'>;

export function CardSelect<T extends string>(props: CardSelectProps<T>) {
  const {
    options,
    value,
    defaultValue,
    onChange,
    disabled,
    className,
    error,
    id: formControlId,
    ...fieldsetRest
  } = props;

  const appliedDefaultValueRef = useRef<T | null>(null);
  const groupReactId = useId();
  const groupName = `card-select-${groupReactId.replace(/:/g, '')}`;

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

  const handleSelect = (next: T) => {
    if (disabled) return;
    onChange?.(next);
  };

  const valueForFormLabel =
    value ?? defaultValue ?? options[0]?.value ?? null;

  return (
    <fieldset
      {...fieldsetRest}
      disabled={disabled}
      className={cn('border-0 p-0 m-0 min-w-0', className)}
    >
      <div className="flex gap-3">
        {options.map((option) => {
          const isSelected = currentValue === option.value;
          const Icon = option.icon;
          const optionVariant = option.variant ?? 'default';
          const inputId =
            formControlId != null && valueForFormLabel === option.value
              ? formControlId
              : `${groupName}-${option.value}`;

          return (
            <label
              key={option.value}
              className={cn(
                cardSelectItemVariants({
                  variant: optionVariant,
                  selected: isSelected,
                  disabled,
                  hasError: !!(error && currentValue == null)
                }),
                disabled && 'cursor-not-allowed'
              )}
              htmlFor={inputId}
            >
              <input
                id={inputId}
                type="radio"
                name={groupName}
                value={option.value}
                checked={isSelected}
                disabled={disabled}
                className="sr-only outline-none"
                onChange={() => handleSelect(option.value)}
              />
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
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
