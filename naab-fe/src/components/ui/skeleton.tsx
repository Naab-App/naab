import type * as React from 'react';
import { cn } from '@/utils/common/cn';

function Skeleton(props: React.ComponentProps<'div'>) {
  const { className, ...restProps } = props;

  return (
    <div
      data-slot="skeleton"
      className={cn('bg-accent animate-pulse rounded-md', className)}
      {...restProps}
    />
  );
}

export { Skeleton };
