'use client';

import type * as React from 'react';
import { cn } from '@/utils/common/cn';

export function StepsDialogHeader(props: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="steps-dialog-header"
      className={cn(
        'flex flex-col gap-2 text-center sm:text-start',
        props.className
      )}
      {...props}
    />
  );
}
