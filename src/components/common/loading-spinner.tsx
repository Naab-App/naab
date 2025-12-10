import { type RefAttributes } from 'react';

import { type VariantProps, cva } from 'class-variance-authority';
import { CircleNotchIcon, type IconProps } from '@phosphor-icons/react';

import { cn } from '@/utils/common';

const loadingSpinnerVariants = cva('animate-spin', {
  variants: {
    color: {
      primary: 'text-accent-primary',
      white: 'text-white',
      default: 'text-text-secondary'
    },
    size: {
      xxs: 'size-5',
      xs: 'size-7',
      sm: 'size-10',
      md: 'size-12',
      lg: 'size-16'
    },
    removePadding: {
      true: 'ml-0',
      false: 'ml-1'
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

export default function LoadingSpinner({
  color,
  size,
  removePadding = false,
  ...props
}: LoadingSpinnerProps) {
  const className = cn(
    'animate-spin',
    loadingSpinnerVariants({ color, size, removePadding }),
    props.className
  );

  return <CircleNotchIcon {...props} className={className} weight="bold" />;
}
