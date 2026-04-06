'use client';

import * as React from 'react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { StepsDialogContext } from '@/components/dialogts/common/steps-dialog/context';
import { DrawerTrigger } from '@/components/ui/drawer';

export function StepsDialogTrigger(
  props: React.ComponentProps<typeof DialogPrimitive.Trigger>
) {
  const context = React.useContext(StepsDialogContext);
  const presentation = context?.presentation ?? 'dialog';

  if (presentation === 'drawer') {
    return (
      <DrawerTrigger data-slot="steps-dialog-trigger" {...props} />
    );
  }

  return (
    <DialogPrimitive.Trigger data-slot="steps-dialog-trigger" {...props} />
  );
}
