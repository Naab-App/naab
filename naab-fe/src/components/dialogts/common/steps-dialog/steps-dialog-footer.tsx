'use client';

import type * as React from 'react';
import { cn } from '@/utils/common/cn';

export function StepsDialogFooter(props: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="steps-dialog-footer"
      className={cn(
        'flex flex-col-reverse gap-2 sm:flex-row sm:justify-end',
        props.className
      )}
      {...props}
    />
  );
}
