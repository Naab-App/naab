'use client';

import type * as React from 'react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { useStepsDialog } from '@/components/dialogts/common/steps-dialog/context';
import { DrawerClose } from '@/components/ui/drawer';

export function StepsDialogClose(
  props: React.ComponentProps<typeof DialogPrimitive.Close>
) {
  const stepsDialog = useStepsDialog();

  if (stepsDialog.presentation === 'drawer') {
    return (
      <DrawerClose data-slot="steps-dialog-close" {...props} />
    );
  }

  return <DialogPrimitive.Close data-slot="steps-dialog-close" {...props} />;
}
