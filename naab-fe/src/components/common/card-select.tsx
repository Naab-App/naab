import { type ComponentPropsWithoutRef, useEffect, useId, useRef } from 'react';
import type { CardSelectProps } from '@/@types/common/components/card-select/card-select';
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

function resolveFormControlInputId<T extends string>(params: {
  formControlId: ComponentPropsWithoutRef<'fieldset'>['id'];
  groupName: string;
  optionValue: T;
  valueForFormLabel: T | null;
}): string {
  if (
    params.formControlId != null &&
    params.valueForFormLabel === params.optionValue
  ) {
    return String(params.formControlId);
  }

  return `${params.groupName}-${params.optionValue}`;
}

function getFieldsetPassthrough<T extends string>(
  props: CardSelectProps<T>
): Omit<
  ComponentPropsWithoutRef<'fieldset'>,
  'onChange' | 'children' | 'disabled' | 'className'
> {
  const {
    options: _options,
    value: _value,
    defaultValue: _defaultValue,
    onChange: _onChange,
    disabled: _disabled,
    className: _className,
    error: _error,
    id: _id,
    ...fieldsetProps
  } = props;

  return fieldsetProps;
}

export function CardSelect<T extends string>(props: CardSelectProps<T>) {
  const groupReactId = useId();
  const groupName = `card-select-${groupReactId.replace(/:/g, '')}`;
  const emittedDefaultRef = useRef<T | null>(null);

  const currentValue = props.value ?? props.defaultValue ?? null;
  const showValidationError = Boolean(props.error && currentValue == null);
  const valueForFormLabel =
    props.value ?? props.defaultValue ?? props.options[0]?.value ?? null;

  useEffect(() => {
    if (props.value != null || props.defaultValue == null || !props.onChange) {
      emittedDefaultRef.current = null;

      return;
    }

    if (emittedDefaultRef.current === props.defaultValue) {
      return;
    }

    emittedDefaultRef.current = props.defaultValue;
    props.onChange(props.defaultValue);
  }, [props.defaultValue, props.onChange, props.value]);

  const handleSelect = (next: T) => {
    if (props.disabled) {
      return;
    }

    props.onChange?.(next);
  };

  return (
    <fieldset
      {...getFieldsetPassthrough(props)}
      disabled={props.disabled}
      className="border-0 p-0 m-0 min-w-0 w-full"
    >
      <div className={cn('flex w-full min-w-0 gap-3', props.className)}>
        {props.options.map((option) => {
          const isSelected = currentValue === option.value;
          const Icon = option.icon;
          const optionVariant = option.variant ?? 'default';
          const inputId = resolveFormControlInputId({
            formControlId: props.id,
            groupName,
            optionValue: option.value,
            valueForFormLabel
          });

          return (
            <label
              key={option.value}
              className={cardSelectItemVariants({
                variant: optionVariant,
                selected: isSelected,
                disabled: props.disabled,
                hasError: showValidationError
              })}
              htmlFor={inputId}
            >
              <input
                id={inputId}
                type="radio"
                name={groupName}
                value={option.value}
                checked={isSelected}
                disabled={props.disabled}
                className="sr-only outline-none"
                onChange={() => handleSelect(option.value)}
              />
              {Icon ? (
                <Icon
                  className={cn(
                    cardSelectIconVariants({
                      variant: optionVariant,
                      selected: isSelected
                    })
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
