import * as React from 'react';
import { type VariantProps, cva } from 'class-variance-authority';
import { useTextFieldState } from '@/hooks/common/text-field-state';
import { cn } from '@/utils/common/cn';
import { isDataInvalid } from '@/utils/common/data-invalid';

const textareaVariants = cva(
  'min-h-16 w-full resize-y rounded-lg border bg-background-base px-3 py-2 text-text-primary placeholder:text-text-tertiary outline-none transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50',
  {
    variants: {
      variant: {
        default:
          'border-border-default hover:border-primary focus:border-primary',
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
      value,
      className,
      variant,
      preferredDir,
      ignoreEffectiveDir,
      autoFocus: rawAutoFocus,
      onChange,
      ...textareaProps
    } = props;
    const { currentValue, resolvedAutoFocus, resolvedDir } = useTextFieldState({
      value,
      preferredDir,
      ignoreEffectiveDir,
      autoFocus: rawAutoFocus,
      inputMode: textareaProps.inputMode,
      placeholder: textareaProps.placeholder
    });
    const textareaVariant = isDataInvalid(props) ? 'error' : variant;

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
        {...textareaProps}
        value={currentValue}
        autoFocus={resolvedAutoFocus}
        onChange={onChange}
      />
    );
  }
);

Textarea.displayName = 'Textarea';

export { Textarea };
