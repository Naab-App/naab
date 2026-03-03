'use client';

import type * as React from 'react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { cn } from '@/utils/common/cn';

export function StepsDialogTitle(
  props: React.ComponentProps<typeof DialogPrimitive.Title>
) {
  return (
    <DialogPrimitive.Title
      data-slot="steps-dialog-title"
      className={cn(
        'min-w-0 truncate text-lg leading-[1.5] font-medium text-start',
        props.className
      )}
      {...props}
    />
  );
}
