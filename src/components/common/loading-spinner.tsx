import type { RefAttributes } from 'react';
import { type IconProps, SpinnerIcon } from '@phosphor-icons/react';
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
    size: 'md'
  }
});

export type LoadingSpinnerProps = Omit<IconProps, 'ref'> &
  RefAttributes<SVGSVGElement> &
  VariantProps<typeof loadingSpinnerVariants>;

export function LoadingSpinner(props: LoadingSpinnerProps) {
  const removePadding = props.removePadding ?? false;
  const className = cn(
    'animate-spin',
    loadingSpinnerVariants({
      color: props.color,
      size: props.size,
      removePadding
    }),
    props.className
  );

  return <SpinnerIcon className={className} weight="regular" />;
}
