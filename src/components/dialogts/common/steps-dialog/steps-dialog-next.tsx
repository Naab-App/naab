'use client';

import * as React from 'react';
import { StepsDialogContext } from '@/components/dialogts/common/steps-dialog/context';
import { Button } from '@/components/ui/button';

interface StepsDialogNextProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}

export function StepsDialogNext(props: StepsDialogNextProps) {
  const context = React.useContext(StepsDialogContext);

  if (!context) {
    throw new Error('StepsDialogNext must be used within a StepsDialog');
  }

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    props.onClick?.(event);
    if (!context.isLastStep) {
      context.goNext();
    }
  };

  return (
    <Button
      type="button"
      size="lgTall"
      onClick={handleClick}
      disabled={props.disabled}
      className={props.className}
    >
      {props.children}
    </Button>
  );
}
