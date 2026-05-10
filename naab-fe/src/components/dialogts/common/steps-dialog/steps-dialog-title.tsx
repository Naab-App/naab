'use client';

import type * as React from 'react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { useStepsDialog } from '@/components/dialogts/common/steps-dialog/context';
import { DrawerTitle } from '@/components/ui/drawer';
import { cn } from '@/utils/common/cn';

export function StepsDialogTitle(
  props: React.ComponentProps<typeof DialogPrimitive.Title>
) {
  const stepsDialog = useStepsDialog();
  const { className: classNameProp, ...rest } = props;
  const className = cn(
    'min-w-0 truncate text-lg leading-[1.5] font-medium text-start',
    classNameProp
  );

  if (stepsDialog.presentation === 'drawer') {
    return (
      <DrawerTitle
        data-slot="steps-dialog-title"
        className={className}
        {...rest}
      />
    );
  }

  return (
    <DialogPrimitive.Title
      data-slot="steps-dialog-title"
      className={className}
      {...rest}
    />
  );
}
