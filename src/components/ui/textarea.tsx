import * as React from 'react';
import { type VariantProps, cva } from 'class-variance-authority';
import { useDirection } from '@/hooks/common/use-direction';
import { canAutoFocus } from '@/utils/common/can-auto-focus';
import { cn } from '@/utils/common/cn';
import { computeTextDirection } from '@/utils/common/compute-text-direction';

const textareaVariants = cva(
  'min-h-16 w-full resize-y rounded-lg border bg-background-base px-3 py-2 text-text-primary placeholder:text-text-tertiary outline-none transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50',
  {
    variants: {
      variant: {
        default:
          'border-border-default hover:border-border-dark focus:border-border-dark',
        error: 'border-error/90 hover:border-error focus:border-error'
      }
    },
    defaultVariants: {
      variant: 'default'
    }
  }
);

type TextareaVariantProps = VariantProps<typeof textareaVariants>;

type TextareaProps = Omit<
  React.ComponentProps<'textarea'>,
  keyof TextareaVariantProps
> &
  TextareaVariantProps & {
    preferredDir?: 'rtl' | 'ltr';
    ignoreEffectiveDir?: boolean;
  };

function Textarea(props: TextareaProps) {
  const {
    className,
    variant,
    autoFocus: rawAutoFocus,
    value,
    preferredDir,
    ignoreEffectiveDir,
    ...textareaProps
  } = props;
  const documentDirection = useDirection();
  const textareaVariant = textareaProps['aria-invalid'] ? 'error' : variant;
  const resolvedAutoFocus = rawAutoFocus && canAutoFocus();
  const strValue = value?.toString();
  const [internalValue, setInternalValue] = React.useState('');
  const displayValue = value != null ? strValue : internalValue;
  const fallbackDirection = preferredDir ?? documentDirection;

  const effectiveDir = (() => {
    if (displayValue?.length) {
      return computeTextDirection(displayValue) ?? fallbackDirection;
    }

    if (textareaProps.placeholder) {
      return (
        computeTextDirection(textareaProps.placeholder) ?? fallbackDirection
      );
    }

    return fallbackDirection;
  })();
  const resolvedDir = ignoreEffectiveDir ? fallbackDirection : effectiveDir;

  const handleChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    const originalOnChange = textareaProps.onChange;
    const nextValue = event.target.value;
    if (value == null) {
      setInternalValue(nextValue);
    }
    originalOnChange?.(event);
  };

  return (
    <textarea
      data-slot="textarea"
      data-preferred-direction={preferredDir}
      dir={resolvedDir}
      className={cn(
        textareaVariants({ variant: textareaVariant }),
        `direction-${resolvedDir}`,
        className
      )}
      autoFocus={resolvedAutoFocus}
      {...textareaProps}
      value={value ?? ''}
      onChange={handleChange}
    />
  );
}

export { Textarea };
