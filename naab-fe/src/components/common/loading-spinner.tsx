import { SpinnerIcon } from '@phosphor-icons/react';
import { type VariantProps, cva } from 'class-variance-authority';
import { cn } from '@/utils/common/cn';

const loadingSpinnerVariants = cva('animate-spin', {
  variants: {
    color: {
      primary: 'text-accent-primary',
      white: 'text-white',
      primaryForeground: 'text-primary-foreground',
      default: 'text-text-secondary'
    },
    size: {
      xxs: 'size-5',
      xs: 'size-7',
      sm: 'size-9',
      md: 'size-12',
      lg: 'size-16'
    },
    removePadding: {
      true: 'ms-0',
      false: 'ms-1'
    }
  },
  defaultVariants: {
    color: 'default',
    size: 'md',
    removePadding: false
  }
});

export type LoadingSpinnerProps = VariantProps<typeof loadingSpinnerVariants> & {
  className?: string;
};

export function LoadingSpinner(props: LoadingSpinnerProps) {
  return (
    <SpinnerIcon
      weight="regular"
      className={cn(
        loadingSpinnerVariants({
          color: props.color,
          size: props.size,
          removePadding: props.removePadding
        }),
        props.className
      )}
    />
  );
}
