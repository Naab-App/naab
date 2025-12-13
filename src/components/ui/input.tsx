import * as React from 'react';

import { type VariantProps, cva } from 'class-variance-authority';

import { cn, computeTextDirection } from '@/utils/common';

const inputVariants = cva(
  'flex justify-center items-center bg-background-base focus-within:hover:bg-background-base transition-colors duration-150 border placeholder:text-text-tertiary overflow-hidden shadow-xs',
  {
    variants: {
      variant: {
        default:
          'border-border-default hover:border-border-dark focus-within:border-border-dark',
        error: 'border-error/90 hover:border-error focus-within:border-error'
      },
      size: {
        lg: 'h-10 px-3',
        xl: 'h-11 px-3 py-3',
        '2xl': 'h-12.5 px-4 py-3',
        '3xl': 'h-15 px-4 py-2 text-lg'
      },
      roundness: {
        default: 'rounded-lg',
        full: 'rounded-full'
      },
      hasIcon: {
        true: 'flex items-center gap-x-2'
      }
    },
    defaultVariants: {
      variant: 'default',
      size: 'lg',
      roundness: 'default'
    }
  }
);

type InputVariantProps = VariantProps<typeof inputVariants>;

type InputProps = Omit<React.ComponentProps<'input'>, keyof InputVariantProps> &
  InputVariantProps & {
    prefixIcon?: React.ReactNode;
    suffixIcon?: React.ReactNode;
    preferredDir?: 'rtl' | 'ltr';
  };

const InputIcon = (props: { icon?: React.ReactNode; hasValue: boolean }) => {
  if (!props.icon) return null;

  return (
    <span
      className={cn(
        'z-0 flex shrink-0 transition-all duration-100',
        props.hasValue ? 'text-text-primary' : 'text-text-tertiary'
      )}
    >
      {props.icon}
    </span>
  );
};

export const Input = ({
  value,
  className,
  variant,
  size,
  roundness,
  prefixIcon,
  suffixIcon,
  preferredDir = 'ltr',
  ...props
}: InputProps) => {
  const inputVariant = props['aria-invalid'] ? 'error' : variant;
  const strValue = value?.toString();

  const [internalValue, setInternalValue] = React.useState('');

  const displayValue = value !== undefined ? strValue : internalValue;
  const hasValue = value !== undefined && value !== '';

  const effectiveDir = React.useMemo(() => {
    if (displayValue && displayValue.length) {
      if (props.type === 'password') {
        return 'ltr';
      }
      return computeTextDirection(displayValue);
    }

    if (props.placeholder) {
      return computeTextDirection(props.placeholder);
    }

    return 'rtl';
  }, [displayValue, props.placeholder, props.type]);

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const originalOnChange = props.onChange;
    const inputValue = event.target.value;
    setInternalValue(inputValue);

    originalOnChange?.(event);
  };

  return (
    <div
      onClick={(e) => {
        const inputElement = e.currentTarget.querySelector('input');
        inputElement?.focus();
      }}
      className={cn(
        inputVariants({
          variant: inputVariant,
          size,
          roundness,
          hasIcon: !!(prefixIcon || suffixIcon)
        }),
        className
      )}
    >
      <InputIcon icon={prefixIcon} hasValue={hasValue} />
      <input
        data-slot="input"
        data-preferred-direction={preferredDir}
        className={`selection:bg-black selection:text-white h-full w-full bg-transparent text-ellipsis outline-none text-text-primary placeholder:text-text-tertiary direction-${effectiveDir}`}
        {...props}
        value={value ?? ''}
        onChange={handleInputChange}
      />
      <InputIcon icon={suffixIcon} hasValue={hasValue} />
    </div>
  );
};
