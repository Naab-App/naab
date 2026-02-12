import * as React from 'react';

import { cva, type VariantProps } from 'class-variance-authority';

import { canAutoFocus, cn, computeTextDirection } from '@/utils/common';

const inputVariants = cva(
  'flex justify-center cursor-text items-center bg-background-base focus-within:hover:bg-background-base transition-colors duration-150 border placeholder:text-text-tertiary',
  {
    variants: {
      variant: {
        default:
          'border-border-default hover:border-secondary-foreground hover:bg-secondary-hover focus-within:border-border-dark',
        error: 'border-error/90 hover:border-error focus-within:border-error'
      },
      roundness: {
        default: 'rounded-lg',
        full: 'rounded-full'
      },
      size: {
        lg: 'h-10',
        xl: 'h-11',
        '2xl': 'h-12.5',
        '3xl': 'h-15'
      },
      hasIcon: {
        true: 'flex items-center'
      }
    },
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
  };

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

export const Input = ({
  value,
  className,
  variant,
  size,
  roundness,
  prefixIcon,
  suffixIcon,
  preferredDir = 'ltr',
  autoFocus: rawAutoFocus,
  ...props
}: InputProps) => {
  const inputVariant = props['aria-invalid'] ? 'error' : variant;
  const resolvedAutoFocus = rawAutoFocus && canAutoFocus();
  const strValue = value?.toString();

  const [internalValue, setInternalValue] = React.useState('');

  const displayValue = value != null ? strValue : internalValue;
  const hasValue = value != null && value !== '';

  const effectiveDir = React.useMemo(() => {
    if (props.type === 'password' || props.type === 'email') {
      return 'ltr';
    }

    if (displayValue?.length) {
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

  const handleInputWheel = (event: React.WheelEvent<HTMLInputElement>) => {
    if (props.type === 'number') {
      event.currentTarget.blur();
    }

    props.onWheel?.(event);
  };

  return (
    <div
      onClick={(e) => {
        if (props.readOnly) return;
        const inputElement = e.currentTarget.querySelector('input');
        inputElement?.focus();
      }}
      className={cn(
        inputVariants({
          variant: inputVariant,
          roundness,
          size,
          hasIcon: !!(prefixIcon || suffixIcon)
        }),
        props.readOnly && 'pointer-events-none',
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
        dir={effectiveDir}
        className={cn(
          inputInnerVariants({ size }),
          `direction-${effectiveDir}`,
          props.type === 'password' && 'password-input-hide-reveal'
        )}
        {...props}
        autoFocus={resolvedAutoFocus}
        tabIndex={props.readOnly ? -1 : props.tabIndex}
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
