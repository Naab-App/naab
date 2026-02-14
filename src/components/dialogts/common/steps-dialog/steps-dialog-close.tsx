'use client';

import type * as React from 'react';
import { Dialog as DialogPrimitive } from 'radix-ui';

export function StepsDialogClose(
  props: React.ComponentProps<typeof DialogPrimitive.Close>
) {
  return <DialogPrimitive.Close data-slot="steps-dialog-close" {...props} />;
}
