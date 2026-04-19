import * as React from 'react';
import { type VariantProps, cva } from 'class-variance-authority';
import { useTextFieldState } from '@/hooks/common/text-field-state';
import { cn } from '@/utils/common/cn';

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
    const { currentValue, resolvedAutoFocus, resolvedDir } = useTextFieldState({
      value,
      preferredDir,
      ignoreEffectiveDir,
      autoFocus: rawAutoFocus,
      placeholder: textareaProps.placeholder
    });
    const textareaVariant = textareaProps['aria-invalid'] ? 'error' : variant;

    const handleChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
      onChange?.(event);
    };

    return (
      <textarea
        ref={ref}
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
        value={currentValue}
        onChange={handleChange}
      />
    );
  }
);

Textarea.displayName = 'Textarea';

export { Textarea };
