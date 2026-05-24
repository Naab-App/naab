import { type ComponentPropsWithoutRef, useEffect, useId, useRef } from 'react';
import type { CardSelectOption } from '@/@types/common/components/card-select/card-select';
import { cva } from 'class-variance-authority';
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
      }
    ],
    defaultVariants: {
      variant: 'default',
      selected: false,
      disabled: false
    }
  }
);

export type { CardSelectOption } from '@/@types/common/components/card-select/card-select';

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

  const notifiedDefaultRef = useRef(false);
  const groupName = `card-select-${useId().replace(/:/g, '')}`;
  const currentValue = value ?? defaultValue ?? null;
  const labeledValue = value ?? defaultValue;
  const showUnsetError = Boolean(error && currentValue == null);

  useEffect(() => {
    if (
      notifiedDefaultRef.current ||
      defaultValue == null ||
      value != null ||
      !onChange
    ) {
      return;
    }
    notifiedDefaultRef.current = true;
    onChange(defaultValue);
  }, [defaultValue, onChange, value]);

  const handleSelect = (next: T) => {
    if (disabled) return;
    onChange?.(next);
  };

  return (
    <fieldset
      {...fieldsetRest}
      disabled={disabled}
      className="border-0 p-0 m-0 min-w-0 w-full"
    >
      <div className={cn('flex w-full min-w-0 gap-3', className)}>
        {options.map((option) => {
          const isSelected = currentValue === option.value;
          const Icon = option.icon;
          const optionVariant = option.variant ?? 'default';
          const inputId =
            formControlId != null && labeledValue === option.value
              ? formControlId
              : `${groupName}-${option.value}`;

          return (
            <label
              key={option.value}
              className={cn(
                cardSelectItemVariants({
                  variant: optionVariant,
                  selected: isSelected,
                  disabled
                }),
                showUnsetError && !isSelected && 'border-error'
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
              {Icon ? (
                <Icon
                  className={cn(
                    'size-5 transition-colors',
                    isSelected
                      ? optionVariant === 'danger'
                        ? 'text-error'
                        : 'text-primary'
                      : 'text-muted-foreground'
                  )}
                />
              ) : null}
              <span className="text-sm font-medium">{option.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
