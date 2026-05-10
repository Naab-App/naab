'use client';

import type * as React from 'react';
import { Label as LabelPrimitive } from 'radix-ui';
import { cn } from '@/utils/common/cn';

function Label(props: React.ComponentProps<typeof LabelPrimitive.Root>) {
  const { className, ...labelProps } = props;

  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn(
        'flex items-center gap-2 text-sm leading-[1.5] font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50',
        className
      )}
      {...labelProps}
    />
  );
}

export { Label };
