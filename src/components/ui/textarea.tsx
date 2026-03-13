import type * as React from 'react';
import { type VariantProps, cva } from 'class-variance-authority';
import { canAutoFocus } from '@/utils/common/can-auto-focus';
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
  keyof TextareaVariantProps
> &
  TextareaVariantProps;

function Textarea(props: TextareaProps) {
  const {
    className,
    variant,
    autoFocus: rawAutoFocus,
    ...textareaProps
  } = props;
  const textareaVariant = textareaProps['aria-invalid'] ? 'error' : variant;
  const resolvedAutoFocus = rawAutoFocus && canAutoFocus();

  return (
    <textarea
      data-slot="textarea"
      className={cn(textareaVariants({ variant: textareaVariant }), className)}
      autoFocus={resolvedAutoFocus}
      {...textareaProps}
    />
  );
}

export { Textarea };
