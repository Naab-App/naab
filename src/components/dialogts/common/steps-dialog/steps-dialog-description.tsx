'use client';

import type * as React from 'react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { useStepsDialog } from '@/components/dialogts/common/steps-dialog/context';
import { DrawerDescription } from '@/components/ui/drawer';
import { cn } from '@/utils/common/cn';

export function StepsDialogDescription(
  props: React.ComponentProps<typeof DialogPrimitive.Description>
) {
  const stepsDialog = useStepsDialog();
  const { className: classNameProp, ...rest } = props;
  const className = cn(
    'text-muted-foreground text-sm text-start',
    classNameProp
  );

  if (stepsDialog.presentation === 'drawer') {
    return (
      <DrawerDescription
        data-slot="steps-dialog-description"
        className={className}
        {...rest}
      />
    );
  }

  return (
    <DialogPrimitive.Description
      data-slot="steps-dialog-description"
      className={className}
      {...rest}
    />
  );
}
