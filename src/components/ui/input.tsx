import * as React from 'react';
import { type VariantProps, cva } from 'class-variance-authority';
import { useDirection } from '@/hooks/common/use-direction';
import { canAutoFocus } from '@/utils/common/can-auto-focus';
import { cn } from '@/utils/common/cn';
import { computeTextDirection } from '@/utils/common/compute-text-direction';

const inputVariants = cva(
  'flex justify-center cursor-text items-center bg-background-base focus-within:hover:bg-background-base transition-colors duration-150 placeholder:text-text-tertiary',
  {
    variants: {
      variant: {
        default:
          'border border-border-default hover:border-secondary-foreground hover:bg-secondary-hover focus-within:border-border-dark',
        error:
          'border border-error/90 hover:border-error focus-within:border-error',
        ghost: 'border-b border-border-default -mt-4'
      },
      roundness: {
        default: 'rounded-lg',
        full: 'rounded-full',
        none: 'rounded-none'
      },
      size: {
        md: 'h-9',
        lg: 'h-10',
        xl: 'h-11',
        '2xl': 'h-12.5',
        '3xl': 'h-15'
      },
      hasIcon: {
        true: 'flex items-center'
      }
    },
    compoundVariants: [
      {
        variant: 'ghost',
        className: 'rounded-none'
      }
    ],
    defaultVariants: {
      variant: 'default',
      roundness: 'default',
      size: 'lg'
    }
  }
);

const inputInnerVariants = cva(
  'selection:bg-black selection:text-white dark:selection:bg-white dark:selection:text-black w-full bg-transparent text-ellipsis outline-none text-text-primary placeholder:text-text-tertiary',
  {
    variants: {
      size: {
        md: 'px-3 text-sm',
        lg: 'px-3',
        xl: 'px-3 py-3',
        '2xl': 'px-4 py-3',
        '3xl': 'px-4 py-2 text-lg'
      }
    },
    defaultVariants: {
      size: 'lg'
    }
  }
);

const inputIconVariants = cva('z-0 flex shrink-0 transition-all duration-100', {
  variants: {
    size: {
      md: '',
      lg: '',
      xl: '',
      '2xl': '',
      '3xl': ''
    },
    position: {
      prefix: '',
      suffix: ''
    }
  },
  compoundVariants: [
    { size: 'md', position: 'prefix', class: 'ps-3' },
    { size: 'md', position: 'suffix', class: 'pe-3' },
    { size: 'lg', position: 'prefix', class: 'ps-3' },
    { size: 'lg', position: 'suffix', class: 'pe-3' },
    { size: 'xl', position: 'prefix', class: 'ps-3' },
    { size: 'xl', position: 'suffix', class: 'pe-3' },
    { size: '2xl', position: 'prefix', class: 'ps-4' },
    { size: '2xl', position: 'suffix', class: 'pe-4' },
    { size: '3xl', position: 'prefix', class: 'ps-4' },
    { size: '3xl', position: 'suffix', class: 'pe-4' }
  ],
  defaultVariants: {
    size: 'lg'
  }
});

type InputVariantProps = VariantProps<typeof inputVariants> &
  VariantProps<typeof inputInnerVariants>;

type InputProps = Omit<React.ComponentProps<'input'>, keyof InputVariantProps> &
  InputVariantProps & {
    prefixIcon?: React.ReactNode;
    suffixIcon?: React.ReactNode;
    preferredDir?: 'rtl' | 'ltr';
    ignoreEffectiveDir?: boolean;
  };

function isNumericInputLike(props: React.ComponentProps<'input'>) {
  return (
    props.type === 'number' ||
    props.inputMode === 'decimal' ||
    props.inputMode === 'numeric'
  );
}

const InputIcon = (props: {
  icon?: React.ReactNode;
  hasValue: boolean;
  size?: InputVariantProps['size'];
  position: 'prefix' | 'suffix';
}) => {
  if (!props.icon) return null;

  return (
    <span
      className={cn(
        inputIconVariants({ size: props.size, position: props.position }),
        props.hasValue ? 'text-text-primary' : 'text-text-tertiary'
      )}
    >
      {props.icon}
    </span>
  );
};

export const Input = (props: InputProps) => {
  const {
    value,
    className,
    variant,
    size,
    roundness,
    prefixIcon,
    suffixIcon,
    preferredDir,
    ignoreEffectiveDir,
    autoFocus: rawAutoFocus,
    ...inputProps
  } = props;
  const documentDirection = useDirection();

  const inputVariant = inputProps['aria-invalid'] ? 'error' : variant;
  const strValue = value?.toString();

  const [internalValue, setInternalValue] = React.useState('');

  const displayValue = value != null ? strValue : internalValue;
  const hasValue = value != null && value !== '';
  const fallbackDirection = preferredDir ?? documentDirection;

  const effectiveDir = (() => {
    if (inputProps.type === 'password' || inputProps.type === 'email') {
      return 'ltr';
    }

    if (isNumericInputLike(inputProps)) {
      return fallbackDirection;
    }

    if (displayValue?.length) {
      return computeTextDirection(displayValue) ?? fallbackDirection;
    }

    if (inputProps.placeholder) {
      return computeTextDirection(inputProps.placeholder) ?? fallbackDirection;
    }

    return fallbackDirection;
  })();
  const resolvedDir = ignoreEffectiveDir ? fallbackDirection : effectiveDir;
  const resolvedAutoFocus = rawAutoFocus && canAutoFocus();

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const originalOnChange = inputProps.onChange;
    const inputValue = event.target.value;
    setInternalValue(inputValue);

    originalOnChange?.(event);
  };

  const handleInputWheel = (event: React.WheelEvent<HTMLInputElement>) => {
    if (inputProps.type === 'number') {
      event.currentTarget.blur();
    }

    inputProps.onWheel?.(event);
  };

  return (
    <div
      onClick={(e) => {
        if (inputProps.readOnly || inputProps.disabled) return;
        if (e.target instanceof HTMLInputElement) return;
        e.preventDefault();
        e.currentTarget.querySelector<HTMLInputElement>('input')?.focus();
      }}
      className={cn(
        inputVariants({
          variant: inputVariant,
          roundness,
          size,
          hasIcon: !!(prefixIcon || suffixIcon)
        }),
        inputProps.readOnly && 'pointer-events-none',
        className
      )}
    >
      <InputIcon
        icon={prefixIcon}
        hasValue={hasValue}
        size={size}
        position="prefix"
      />
      <input
        data-slot="input"
        data-preferred-direction={preferredDir}
        dir={resolvedDir}
        className={cn(
          inputInnerVariants({ size }),
          `direction-${resolvedDir}`,
          inputProps.type === 'password' && 'password-input-hide-reveal'
        )}
        {...inputProps}
        autoFocus={resolvedAutoFocus}
        tabIndex={inputProps.readOnly ? -1 : inputProps.tabIndex}
        value={value ?? ''}
        onChange={handleInputChange}
        onWheel={handleInputWheel}
      />
      <InputIcon
        icon={suffixIcon}
        hasValue={hasValue}
        size={size}
        position="suffix"
      />
    </div>
  );
};
