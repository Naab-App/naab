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

export type DialogStackNextProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  asChild?: boolean;
};

export function DialogStackNext(props: DialogStackNextProps) {
  const { children, className, asChild, onClick, ...nextProps } = props;
  const context = useContext(DialogStackContext);

  if (!context) {
    throw new Error('DialogStackNext must be used within a DialogStack');
  }

  const handleNext = () => {
    if (context.activeIndex < context.totalDialogs - 1) {
      context.setActiveIndex(context.activeIndex + 1);
    }
  };

  const handleClick: MouseEventHandler<HTMLButtonElement> = (event) => {
    handleNext();
    onClick?.(event);
  };

  if (asChild && children) {
    const child = children as ReactElement<{
      onClick?: MouseEventHandler<HTMLButtonElement>;
      className?: string;
    }>;

    return cloneElement(child, {
      onClick: (event: MouseEvent<HTMLButtonElement>) => {
        handleNext();
        child.props.onClick?.(event);
      },
      className: cn(className, child.props.className),
      ...nextProps
    });
  }

  return (
    <button
      className={cn(DIALOG_STACK_BUTTON_BASE_CLASS, className)}
      disabled={context.activeIndex >= context.totalDialogs - 1}
      onMouseDown={handleClick}
      type="button"
      {...nextProps}
    >
      {children || 'Next'}
    </button>
  );
}
