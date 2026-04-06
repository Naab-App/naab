'use client';

import type { HTMLAttributes } from 'react';
import { useContext, useEffect, useRef } from 'react';
import { DialogStackContext } from '@/components/dialogts/vendor/kibo-ui/dialog-stack/dialog-stack-context';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useDirection } from '@/hooks/common/use-direction';
import { canAutoFocus } from '@/utils/common/can-auto-focus';
import { cn } from '@/utils/common/cn';
import { scheduleSelectEndAfterControlledUpdate } from '@/utils/common/select-end-of-input-value';

export type DialogStackContentProps = HTMLAttributes<HTMLDivElement> & {
  index?: number;
  offset?: number;
};

export function DialogStackContent(props: DialogStackContentProps) {
  const {
    children,
    className,
    index = 0,
    offset = 10,
    ...contentProps
  } = props;
  const context = useContext(DialogStackContext);
  const contentRef = useRef<HTMLDivElement>(null);
  const { isMobile } = useBreakpoint();
  const direction = useDirection();

  if (!context) {
    throw new Error('DialogStackContent must be used within a DialogStack');
  }

  useEffect(() => {
    const element = contentRef.current;
    if (!element) {
      return;
    }

    const reportHeight = () => {
      const height = element.offsetHeight;
      if (height > 0) {
        context.setHeight(index, height);
      }
    };

    reportHeight();

    const resizeObserver = new ResizeObserver(() => {
      reportHeight();
    });

    resizeObserver.observe(element);

    return () => {
      resizeObserver.disconnect();
    };
  }, [index, context]);

  const isActive = context.activeIndex === index;
  const prevActiveRef = useRef(isActive);

  useEffect(() => {
    const wasActive = prevActiveRef.current;
    prevActiveRef.current = isActive;

    if (!isActive || wasActive || !context.isOpen) {
      return;
    }

    if (isMobile) {
      return;
    }

    if (!canAutoFocus()) {
      return;
    }

    const element = contentRef.current;
    if (!element) {
      return;
    }

    const raf = requestAnimationFrame(() => {
      const candidates = element.querySelectorAll<HTMLElement>(
        'input:not([type="hidden"]), textarea'
      );

      for (const candidate of candidates) {
        if (
          candidate.matches('[disabled], [hidden], [aria-hidden="true"]') ||
          candidate.tabIndex < 0
        ) {
          continue;
        }

        candidate.focus({ preventScroll: true });
        scheduleSelectEndAfterControlledUpdate(candidate);
        break;
      }
    });

    return () => cancelAnimationFrame(raf);
  }, [context.isOpen, isActive, isMobile]);

  const handleClick = () => {
    if (context.clickable && context.activeIndex > index) {
      context.setActiveIndex(index);
    }
  };

  const distanceFromActive = index - context.activeIndex;
  const translateY =
    distanceFromActive < 0
      ? `-${Math.abs(distanceFromActive) * offset}px`
      : `${Math.abs(distanceFromActive) * offset}px`;

  return (
    <div
      ref={contentRef}
      data-slot="dialog-stack-content"
      data-dms-dialog-open="true"
      className={cn(
        'bg-background grid h-auto w-full gap-6 border p-6 shadow-lg transition-all duration-300',
        isMobile
          ? 'max-h-[95dvh] overflow-y-auto rounded-t-2xl rounded-b-none'
          : 'rounded-3xl',
        className
      )}
      onClick={handleClick}
      dir={direction}
      style={{
        top: isMobile ? 'auto' : 0,
        bottom: isMobile ? 0 : 'auto',
        transform: `translateY(${translateY})`,
        width: `calc(100% - ${Math.abs(distanceFromActive) * 10}px)`,
        zIndex: 50 - Math.abs(context.activeIndex - index),
        position: 'absolute',
        opacity: distanceFromActive > 0 ? 0 : 1,
        cursor:
          context.clickable && context.activeIndex > index
            ? 'pointer'
            : 'default'
      }}
      {...contentProps}
    >
      <div
        className={cn(
          'h-full w-full transition-all duration-300',
          context.activeIndex !== index &&
            'pointer-events-none select-none opacity-0'
        )}
      >
        {children}
      </div>
    </div>
  );
}
