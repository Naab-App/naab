import type * as React from 'react';
import { type VariantProps, cva } from 'class-variance-authority';
import { cn } from '@/utils/common/cn';

const kbdVariants = cva(
  "text-text-secondary pointer-events-none inline-flex h-5 w-fit min-w-5 items-center justify-center gap-1 rounded-sm px-1 text-xs font-medium select-none [&_svg:not([class*='size-'])]:size-3",
  {
    variants: {
      variant: {
        default: 'bg-background-muted',
        outline:
          'bg-background-base border border-border-default text-text-tertiary'
      },
      size: {
        sm: 'h-5 min-w-5 px-1 text-xs',
        md: 'h-6 min-w-6 px-1.5 rounded-md text-xs'
      }
    },
    defaultVariants: {
      variant: 'default',
      size: 'sm'
    }
  }
);

export type KbdProps = React.ComponentProps<'kbd'> &
  VariantProps<typeof kbdVariants>;

function Kbd(props: KbdProps) {
  const variant = props.variant;
  const size = props.size;
  const className = props.className;
  const kbdProps = { ...props } as Record<string, unknown>;
  delete kbdProps.variant;
  delete kbdProps.size;
  delete kbdProps.className;

  return (
    <kbd
      data-slot="kbd"
      className={cn(
        kbdVariants({
          variant,
          size
        }),
        className
      )}
      {...(kbdProps as React.ComponentProps<'kbd'>)}
    />
  );
}

function KbdGroup(props: React.ComponentProps<'div'>) {
  const className = props.className;
  const kbdGroupProps = { ...props } as Record<string, unknown>;
  delete kbdGroupProps.className;

  return (
    <kbd
      data-slot="kbd-group"
      className={cn(
        'inline-flex flex-row-reverse items-center gap-1',
        className
      )}
      {...(kbdGroupProps as React.ComponentProps<'div'>)}
    />
  );
}

export { Kbd, KbdGroup, kbdVariants };
