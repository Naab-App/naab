'use client';

import type * as React from 'react';
import { Dialog as DialogPrimitive } from 'radix-ui';

export function StepsDialogTrigger(
  props: React.ComponentProps<typeof DialogPrimitive.Trigger>
) {
  return (
    <DialogPrimitive.Trigger data-slot="steps-dialog-trigger" {...props} />
  );
}
