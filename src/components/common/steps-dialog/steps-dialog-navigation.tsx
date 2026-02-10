'use client';

import * as React from 'react';

import { Button } from '@/components/ui/button';
import { cn } from '@/utils/common';

import { StepsDialogContext } from './context';

interface StepsDialogNextProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}

export function StepsDialogNext(props: StepsDialogNextProps) {
  const context = React.useContext(StepsDialogContext);

  if (!context) {
    throw new Error('StepsDialogNext must be used within a StepsDialog');
  }

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    props.onClick?.(e);
    if (!context.isLastStep) {
      context.goNext();
    }
  };

  return (
    <Button
      type="button"
      onClick={handleClick}
      disabled={props.disabled}
      className={props.className}
    >
      {props.children}
    </Button>
  );
}

interface StepsDialogPreviousProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}

export function StepsDialogPrevious(props: StepsDialogPreviousProps) {
  const context = React.useContext(StepsDialogContext);

  if (!context) {
    throw new Error('StepsDialogPrevious must be used within a StepsDialog');
  }

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    context.goPrevious();
    props.onClick?.(e);
  };

  return (
    <Button
      type="button"
      className={cn(
        'inline-flex items-center justify-center whitespace-nowrap rounded-md font-medium text-sm ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
        props.className
      )}
      onClick={handleClick}
      disabled={props.disabled || context.isFirstStep}
    >
      {props.children}
    </Button>
  );
}
