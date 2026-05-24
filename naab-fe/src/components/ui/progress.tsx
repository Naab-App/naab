import type * as React from 'react';
import { Progress as ProgressPrimitive } from 'radix-ui';
import { cn } from '@/utils/common/cn';

function Progress(
  props: React.ComponentProps<typeof ProgressPrimitive.Root>
) {
  const { className, value, ...rootProps } = props;

  return (
    <ProgressPrimitive.Root
      data-slot="progress"
      className={cn(
        'relative h-2 w-full overflow-hidden rounded-full bg-primary/20',
        className
      )}
      {...rootProps}
    >
      <ProgressPrimitive.Indicator
        className="h-full bg-primary transition-all [direction:inherit]"
        style={{ width: `${value ?? 0}%` }}
      />
    </ProgressPrimitive.Root>
  );
}

export { Progress };
