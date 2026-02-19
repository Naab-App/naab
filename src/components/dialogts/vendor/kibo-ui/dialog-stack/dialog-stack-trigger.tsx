'use client';

import type {
  ButtonHTMLAttributes,
  MouseEvent,
  MouseEventHandler,
  ReactElement
} from 'react';
import { cloneElement, useContext } from 'react';
import { DIALOG_STACK_BUTTON_BASE_CLASS } from '@/components/dialogts/vendor/kibo-ui/dialog-stack/dialog-stack-button-base-class';
import { DialogStackContext } from '@/components/dialogts/vendor/kibo-ui/dialog-stack/dialog-stack-context';
import { cn } from '@/utils/common/cn';

export type DialogStackTriggerProps =
  ButtonHTMLAttributes<HTMLButtonElement> & {
    asChild?: boolean;
  };

export function DialogStackTrigger(props: DialogStackTriggerProps) {
  const { children, className, onClick, asChild, ...triggerProps } = props;
  const context = useContext(DialogStackContext);

  if (!context) {
    throw new Error('DialogStackTrigger must be used within a DialogStack');
  }

  const handleClick: MouseEventHandler<HTMLButtonElement> = (event) => {
    context.setIsOpen(true);
    onClick?.(event);
  };

  if (asChild && children) {
    const child = children as ReactElement<{
      onClick?: MouseEventHandler<HTMLButtonElement>;
      className?: string;
    }>;

    return cloneElement(child, {
      onClick: (event: MouseEvent<HTMLButtonElement>) => {
        handleClick(event);
        child.props.onClick?.(event);
      },
      className: cn(className, child.props.className),
      ...triggerProps
    });
  }

  return (
    <button
      className={cn(
        DIALOG_STACK_BUTTON_BASE_CLASS,
        'bg-primary text-primary-foreground h-10 px-4 py-2 hover:bg-primary/90',
        className
      )}
      onMouseDown={handleClick}
      {...triggerProps}
    >
      {children}
    </button>
  );
}
