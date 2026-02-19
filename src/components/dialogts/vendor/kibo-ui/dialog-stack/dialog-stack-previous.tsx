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

export type DialogStackPreviousProps =
  ButtonHTMLAttributes<HTMLButtonElement> & {
    asChild?: boolean;
  };

export function DialogStackPrevious(props: DialogStackPreviousProps) {
  const { children, className, asChild, onClick, ...previousProps } = props;
  const context = useContext(DialogStackContext);

  if (!context) {
    throw new Error('DialogStackPrevious must be used within a DialogStack');
  }

  const handlePrevious = () => {
    if (context.activeIndex > 0) {
      context.setActiveIndex(context.activeIndex - 1);
    }
  };

  const handleClick: MouseEventHandler<HTMLButtonElement> = (event) => {
    handlePrevious();
    onClick?.(event);
  };

  if (asChild && children) {
    const child = children as ReactElement<{
      onClick?: MouseEventHandler<HTMLButtonElement>;
      className?: string;
    }>;

    return cloneElement(child, {
      onClick: (event: MouseEvent<HTMLButtonElement>) => {
        handlePrevious();
        child.props.onClick?.(event);
      },
      className: cn(className, child.props.className),
      ...previousProps
    });
  }

  return (
    <button
      className={cn(DIALOG_STACK_BUTTON_BASE_CLASS, className)}
      disabled={context.activeIndex <= 0}
      onMouseDown={handleClick}
      type="button"
      {...previousProps}
    >
      {children || 'Previous'}
    </button>
  );
}
