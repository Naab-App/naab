'use client';

import type * as React from 'react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { cn } from '@/utils/common/cn';

export function StepsDialogDescription(
  props: React.ComponentProps<typeof DialogPrimitive.Description>
) {
  return (
    <DialogPrimitive.Description
      data-slot="steps-dialog-description"
      className={cn(
        'text-muted-foreground text-sm text-start',
        props.className
      )}
      {...props}
    />
  );
}
