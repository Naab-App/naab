import * as React from 'react';
import { type VariantProps, cva } from 'class-variance-authority';
import type { InputAdornmentSize } from '@/@types/common/utils/input-adornment';
import { useTextFieldState } from '@/hooks/common/text-field-state';
import { assignRef } from '@/utils/common/assign-ref';
import { cn } from '@/utils/common/cn';
import { isDataInvalid } from '@/utils/common/data-invalid';
import {
  getInputIconClassName,
  shouldSkipInputContainerFocus
} from '@/utils/common/input-adornment';

const inputSizeVariants = {
  md: 'h-9',
  lg: 'h-10',
  xl: 'h-11',
  '2xl': 'h-12.5',
  '3xl': 'h-15'
} as const satisfies Record<InputAdornmentSize, string>;

const inputInnerSizeVariants = {
  md: 'px-3 text-sm',
  lg: 'px-3',
  xl: 'px-3 py-3',
  '2xl': 'px-4 py-3',
  '3xl': 'px-4 py-2 text-lg'
} as const satisfies Record<InputAdornmentSize, string>;

const inputVariants = cva(
  'flex justify-center cursor-text items-center bg-background-base focus-within:hover:bg-background-base transition-colors duration-150 placeholder:text-text-tertiary has-[:disabled]:pointer-events-none has-[:disabled]:opacity-50',
  {
    variants: {
      variant: {
        default:
          'border border-border-default hover:border-primary hover:bg-secondary-hover focus-within:border-primary',
        error:
          'border border-error/90 hover:border-error focus-within:border-error',
        ghost: 'border-b border-border-default -mt-4'
      },
      roundness: {
        default: 'rounded-lg',
        full: 'rounded-full',
        none: 'rounded-none'
      },
      size: inputSizeVariants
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
  'w-full bg-transparent text-ellipsis outline-none text-text-primary placeholder:text-text-tertiary disabled:cursor-not-allowed',
  {
    variants: {
      size: inputInnerSizeVariants
    },
    defaultVariants: {
      size: 'lg'
    }
  }
);

type InputVariantProps = VariantProps<typeof inputVariants> &
  VariantProps<typeof inputInnerVariants>;

type InputProps = Omit<
  React.ComponentProps<'input'>,
  keyof InputVariantProps | 'defaultValue'
> &
  InputVariantProps & {
    prefixIcon?: React.ReactNode;
    suffixIcon?: React.ReactNode;
    preferredDir?: 'rtl' | 'ltr';
    ignoreEffectiveDir?: boolean;
  };

function handleInputWheel(
  event: React.WheelEvent<HTMLInputElement>,
  onWheel: React.WheelEventHandler<HTMLInputElement> | undefined
) {
  if (event.currentTarget.type === 'number') {
    event.currentTarget.blur();
  }

  onWheel?.(event);
}

function InputIcon(props: {
  icon?: React.ReactNode;
  hasValue: boolean;
  size?: InputAdornmentSize | null;
  position: 'prefix' | 'suffix';
}) {
  if (!props.icon) return null;

  return (
    <span
      className={getInputIconClassName(
        props.size,
        props.position,
        props.hasValue
      )}
    >
      {props.icon}
    </span>
  );
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  function Input(props, ref) {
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
      onChange,
      onWheel,
      ...inputProps
    } = props;
    const { currentValue, hasValue, resolvedAutoFocus, resolvedDir } =
      useTextFieldState({
        value,
        preferredDir,
        ignoreEffectiveDir,
        autoFocus: rawAutoFocus,
        inputMode: inputProps.inputMode,
        placeholder: inputProps.placeholder,
        type: inputProps.type
      });
    const inputVariant = isDataInvalid(inputProps) ? 'error' : variant;
    const inputRef = React.useRef<HTMLInputElement>(null);
    const setInputRef = React.useCallback(
      (node: HTMLInputElement | null) => {
        inputRef.current = node;
        assignRef(ref, node);
      },
      [ref]
    );

    return (
      <div
        onClick={(event) => {
          if (
            inputProps.disabled ||
            shouldSkipInputContainerFocus(event.target)
          ) {
            return;
          }

          inputRef.current?.focus();
        }}
        className={cn(
          inputVariants({
            variant: inputVariant,
            roundness,
            size
          }),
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
          ref={setInputRef}
          data-slot="input"
          data-preferred-direction={preferredDir}
          dir={resolvedDir}
          className={cn(
            inputInnerVariants({ size }),
            resolvedDir === 'rtl' ? 'direction-rtl' : 'direction-ltr'
          )}
          {...inputProps}
          value={currentValue}
          autoFocus={resolvedAutoFocus}
          onChange={onChange}
          onWheel={(event) => handleInputWheel(event, onWheel)}
        />
        <InputIcon
          icon={suffixIcon}
          hasValue={hasValue}
          size={size}
          position="suffix"
        />
      </div>
    );
  }
);

Input.displayName = 'Input';

export { Input };
