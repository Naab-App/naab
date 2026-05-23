import * as React from 'react';
import { type VariantProps, cva } from 'class-variance-authority';
import { useDirection } from '@/hooks/common/direction';
import { resolveTextFieldState } from '@/utils/common/resolve-text-field-direction';
import { cn } from '@/utils/common/cn';
import { isDataInvalid } from '@/utils/common/data-invalid';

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
  keyof TextareaVariantProps | 'defaultValue'
> &
  TextareaVariantProps & {
    preferredDir?: 'rtl' | 'ltr';
    ignoreEffectiveDir?: boolean;
  };

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(props, ref) {
    const {
      className,
      variant,
      autoFocus: rawAutoFocus,
      value,
      preferredDir,
      ignoreEffectiveDir,
      onChange,
      ...textareaProps
    } = props;
    const { currentValue, resolvedAutoFocus, resolvedDir } = resolveTextFieldState(
      preferredDir ?? useDirection(),
      {
        value,
        ignoreEffectiveDir,
        autoFocus: rawAutoFocus,
        placeholder: textareaProps.placeholder
      }
    );
    const textareaVariant = isDataInvalid(textareaProps) ? 'error' : variant;

    return (
      <textarea
        ref={ref}
        data-slot="textarea"
        data-preferred-direction={preferredDir}
        dir={resolvedDir}
        className={cn(
          textareaVariants({ variant: textareaVariant }),
          resolvedDir === 'rtl' ? 'direction-rtl' : 'direction-ltr',
          className
        )}
        autoFocus={resolvedAutoFocus}
        {...textareaProps}
        value={currentValue}
        onChange={onChange}
      />
    );
  }
);

Textarea.displayName = 'Textarea';

export { Textarea };
