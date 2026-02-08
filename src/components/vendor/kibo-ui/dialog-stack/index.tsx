'use client';

import type {
  ButtonHTMLAttributes,
  Dispatch,
  HTMLAttributes,
  MouseEvent,
  MouseEventHandler,
  ReactElement,
  SetStateAction
} from 'react';
import {
  Children,
  cloneElement,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState
} from 'react';

import { useControllableState } from '@radix-ui/react-use-controllable-state';
import {
  AnimatePresence,
  type HTMLMotionProps,
  motion,
  useMotionValue
} from 'framer-motion';
import { Portal } from 'radix-ui';

import { useBreakpoint, useDirection, useSwipeToDismiss } from '@/hooks/common';
import { useDialogsStore } from '@/stores/dialogs';
import { cn } from '@/utils/common';

const OVERLAY_ANIMATION = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.15, ease: 'easeInOut' as const }
};

const CONTENT_ANIMATION = {
  initial: { opacity: 0, scale: 0.99 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.95 },
  transition: { duration: 0.15, ease: 'easeInOut' as const }
};

type DialogStackContextType = {
  dialogId: string;
  activeIndex: number;
  setActiveIndex: Dispatch<SetStateAction<number>>;
  totalDialogs: number;
  setTotalDialogs: Dispatch<SetStateAction<number>>;
  heights: number[];
  setHeight: (index: number, height: number) => void;
  isOpen: boolean;
  setIsOpen: Dispatch<SetStateAction<boolean>>;
  clickable: boolean;
  onOverlayBack?: (activeIndex: number) => void;
};

export const DialogStackContext = createContext<DialogStackContextType>({
  dialogId: '',
  activeIndex: 0,
  setActiveIndex: () => {},
  totalDialogs: 0,
  setTotalDialogs: () => {},
  heights: [],
  setHeight: () => {},
  isOpen: false,
  setIsOpen: () => {},
  clickable: false,
  onOverlayBack: undefined
});

type DialogStackChildProps = {
  index?: number;
};

export type DialogStackProps = HTMLAttributes<HTMLDivElement> & {
  open?: boolean;
  clickable?: boolean;
  onOpenChange?: (open: boolean) => void;
  defaultOpen?: boolean;
  onOverlayBack?: (activeIndex: number) => void;
};

export const DialogStack = ({
  children,
  className,
  open,
  defaultOpen = false,
  onOpenChange,
  clickable = false,
  onOverlayBack,
  ...props
}: DialogStackProps) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isOpen, setIsOpen] = useControllableState({
    defaultProp: defaultOpen,
    prop: open,
    onChange: onOpenChange
  });
  const reactId = useId();
  const dialogIdRef = useRef(`dialog-stack-${reactId}`);

  const closeDialog = useCallback(() => {
    setIsOpen(false);
  }, [setIsOpen]);

  useEffect(() => {
    const dialogId = dialogIdRef.current;
    const { registerDialog, unregisterDialog } = useDialogsStore.getState();
    if (isOpen) {
      registerDialog(dialogId, closeDialog);
    } else {
      unregisterDialog(dialogId);
    }
    return () => {
      unregisterDialog(dialogId);
    };
  }, [isOpen, closeDialog]);

  useEffect(() => {
    if (onOpenChange && isOpen !== undefined) {
      onOpenChange(isOpen);
    }
  }, [isOpen, onOpenChange]);

  useEffect(() => {
    if (!isOpen) {
      setActiveIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (activeIndex > 0) {
          onOverlayBack?.(activeIndex);
          setActiveIndex((prev) => prev - 1);
        } else {
          setIsOpen(false);
        }
      }
    };

    document.addEventListener('keydown', handleEscape, { capture: true });
    return () => {
      document.removeEventListener('keydown', handleEscape, { capture: true });
    };
  }, [isOpen, activeIndex, onOverlayBack, setActiveIndex, setIsOpen]);

  return (
    <DialogStackContext.Provider
      value={{
        dialogId: dialogIdRef.current,
        activeIndex,
        setActiveIndex,
        totalDialogs: 0,
        setTotalDialogs: () => {},
        heights: [],
        setHeight: () => {},
        isOpen: isOpen ?? false,
        setIsOpen: (value) => setIsOpen(Boolean(value)),
        clickable,
        onOverlayBack
      }}
    >
      <div className={className} {...props}>
        {children}
      </div>
    </DialogStackContext.Provider>
  );
};

export type DialogStackTriggerProps =
  ButtonHTMLAttributes<HTMLButtonElement> & {
    asChild?: boolean;
  };

export const DialogStackTrigger = ({
  children,
  className,
  onClick,
  asChild,
  ...props
}: DialogStackTriggerProps) => {
  const context = useContext(DialogStackContext);

  if (!context) {
    throw new Error('DialogStackTrigger must be used within a DialogStack');
  }

  const handleClick: MouseEventHandler<HTMLButtonElement> = (e) => {
    context.setIsOpen(true);
    onClick?.(e);
  };

  if (asChild && children) {
    const child = children as ReactElement<{
      onClick: MouseEventHandler<HTMLButtonElement>;
      className?: string;
    }>;
    return cloneElement(child, {
      onClick: (e: MouseEvent<HTMLButtonElement>) => {
        handleClick(e);
        child.props.onClick?.(e);
      },
      className: cn(className, child.props.className),
      ...props
    });
  }

  return (
    <button
      className={cn(
        'inline-flex items-center justify-center whitespace-nowrap rounded-md font-medium text-sm',
        'ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2',
        'focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
        'bg-primary text-primary-foreground hover:bg-primary/90',
        'h-10 px-4 py-2',
        className
      )}
      onClick={handleClick}
      {...props}
    >
      {children}
    </button>
  );
};

export type DialogStackOverlayProps = Omit<HTMLMotionProps<'div'>, 'ref'>;

export const DialogStackOverlay = ({
  className,
  ...props
}: DialogStackOverlayProps) => {
  const context = useContext(DialogStackContext);

  if (!context) {
    throw new Error('DialogStackOverlay must be used within a DialogStack');
  }

  const handleClick = useCallback(() => {
    if (context.activeIndex > 0) {
      context.onOverlayBack?.(context.activeIndex);
      context.setActiveIndex(context.activeIndex - 1);
    } else {
      context.setIsOpen(false);
    }
  }, [context]);

  return (
    <Portal.Root>
      <AnimatePresence>
        {context.isOpen && (
          <motion.div
            key={`${context.dialogId}-overlay`}
            className={cn(
              'fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]',
              className
            )}
            layout={false}
            initial={OVERLAY_ANIMATION.initial}
            animate={OVERLAY_ANIMATION.animate}
            exit={OVERLAY_ANIMATION.exit}
            transition={OVERLAY_ANIMATION.transition}
            onClick={handleClick}
            {...props}
          />
        )}
      </AnimatePresence>
    </Portal.Root>
  );
};

export type DialogStackBodyProps = Omit<
  HTMLMotionProps<'div'>,
  'children' | 'ref'
> & {
  children:
    | ReactElement<DialogStackChildProps>[]
    | ReactElement<DialogStackChildProps>;
};

export const DialogStackBody = ({
  children,
  className,
  style,
  ...props
}: DialogStackBodyProps) => {
  const context = useContext(DialogStackContext);
  const { isMobile } = useBreakpoint();
  const direction = useDirection();
  const motionValue = useMotionValue(0);
  const [totalDialogs, setTotalDialogs] = useState(Children.count(children));
  const [heights, setHeights] = useState<number[]>([]);

  const setHeight = useCallback((index: number, height: number) => {
    setHeights((prev) => {
      const nextHeight = Math.max(0, Math.round(height));
      const currentHeight = prev[index];
      if (currentHeight === nextHeight) {
        return prev;
      }

      if (index < 0) {
        return prev;
      }

      const next =
        prev.length > index
          ? [...prev]
          : [
              ...prev,
              ...Array.from({ length: index + 1 - prev.length }, () => 0)
            ];
      next[index] = nextHeight;
      return next;
    });
  }, []);

  if (!context) {
    throw new Error('DialogStackBody must be used within a DialogStack');
  }

  const activeHeight = heights[context.activeIndex] ?? 0;

  const activeIndex = context.activeIndex;
  const setActiveIndex = context.setActiveIndex;
  const setIsOpen = context.setIsOpen;
  const onOverlayBack = context.onOverlayBack;

  const handleSwipeDismiss = useCallback(() => {
    if (activeIndex > 0) {
      onOverlayBack?.(activeIndex);
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : 0));
      return;
    }

    setIsOpen(false);
  }, [activeIndex, onOverlayBack, setActiveIndex, setIsOpen]);

  const { dragProps } = useSwipeToDismiss({
    direction: 'down',
    onDismiss: handleSwipeDismiss,
    disabled: !isMobile
  });

  const animation = isMobile
    ? {
        initial: { opacity: 0, y: '100%' },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: '100%' },
        transition: { duration: 0.2, ease: 'easeOut' as const }
      }
    : CONTENT_ANIMATION;
  return (
    <DialogStackContext.Provider
      value={{
        ...context,
        totalDialogs,
        setTotalDialogs,
        heights,
        setHeight
      }}
    >
      <Portal.Root>
        <AnimatePresence>
          {context.isOpen && (
            <motion.div
              key={context.dialogId}
              className={cn(
                'pointer-events-none fixed inset-0 z-50 mx-auto flex w-full flex-col items-center justify-center',
                isMobile
                  ? 'max-w-full justify-end'
                  : 'max-w-[calc(100%-2rem)] sm:max-w-lg',
                className
              )}
              dir={direction}
              layout={false}
              style={style}
              initial={animation.initial}
              animate={animation.animate}
              exit={animation.exit}
              transition={animation.transition}
              {...props}
            >
              <motion.div
                className="pointer-events-auto relative flex w-full flex-col items-center justify-center"
                layout={false}
                style={{
                  height: activeHeight || 'auto',
                  transition: 'height 300ms ease-in-out',
                  ...(isMobile ? { y: motionValue } : {})
                }}
                {...(isMobile ? dragProps : {})}
              >
                {Children.map(children, (child, index) => {
                  const childElement = child as ReactElement<{
                    index: number;
                    onClick: MouseEventHandler<HTMLButtonElement>;
                    className?: string;
                  }>;

                  return cloneElement(childElement, {
                    ...childElement.props,
                    index
                  });
                })}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </Portal.Root>
    </DialogStackContext.Provider>
  );
};

export type DialogStackContentProps = HTMLAttributes<HTMLDivElement> & {
  index?: number;
  offset?: number;
};

export const DialogStackContent = ({
  children,
  className,
  index = 0,
  offset = 10,
  ...props
}: DialogStackContentProps) => {
  const context = useContext(DialogStackContext);
  const contentRef = useRef<HTMLDivElement>(null);
  const { isMobile } = useBreakpoint();

  if (!context) {
    throw new Error('DialogStackContent must be used within a DialogStack');
  }

  useEffect(() => {
    const element = contentRef.current;
    if (!element) return;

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

  const handleClick = () => {
    if (context.clickable && context.activeIndex > index) {
      context.setActiveIndex(index ?? 0);
    }
  };

  const distanceFromActive = index - context.activeIndex;
  const translateY =
    distanceFromActive < 0
      ? `-${Math.abs(distanceFromActive) * offset}px`
      : `${Math.abs(distanceFromActive) * offset}px`;

  const direction = useDirection();

  return (
    <div
      ref={contentRef}
      data-slot="dialog-stack-content"
      data-dms-dialog-open="true"
      className={cn(
        'bg-background grid h-auto w-full gap-6 border p-6 shadow-lg transition-all duration-300',
        isMobile
          ? 'rounded-t-2xl rounded-b-none max-h-[95dvh] overflow-y-auto'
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
        zIndex: 50 - Math.abs(context.activeIndex - (index ?? 0)),
        position: 'absolute',
        opacity: distanceFromActive > 0 ? 0 : 1,
        cursor:
          context.clickable && context.activeIndex > index
            ? 'pointer'
            : 'default'
      }}
      {...props}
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
};

export type DialogStackTitleProps = HTMLAttributes<HTMLHeadingElement>;

export const DialogStackTitle = ({
  children,
  className,
  ...props
}: DialogStackTitleProps) => (
  <h2
    className={cn('text-lg leading-[1.5] font-medium text-start', className)}
    {...props}
  >
    {children}
  </h2>
);

export type DialogStackDescriptionProps = HTMLAttributes<HTMLParagraphElement>;

export const DialogStackDescription = ({
  children,
  className,
  ...props
}: DialogStackDescriptionProps) => (
  <p
    className={cn('text-muted-foreground text-sm text-start', className)}
    {...props}
  >
    {children}
  </p>
);

export type DialogStackHeaderProps = HTMLAttributes<HTMLDivElement>;

export const DialogStackHeader = ({
  className,
  ...props
}: DialogStackHeaderProps) => (
  <div
    className={cn('flex flex-col gap-2 text-center sm:text-start', className)}
    {...props}
  />
);

export type DialogStackFooterProps = HTMLAttributes<HTMLDivElement>;

export const DialogStackFooter = ({
  children,
  className,
  ...props
}: DialogStackFooterProps) => (
  <div
    className={cn(
      'flex flex-col-reverse gap-2 sm:flex-row sm:justify-end',
      className
    )}
    {...props}
  >
    {children}
  </div>
);

export type DialogStackNextProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  asChild?: boolean;
};

export const DialogStackNext = ({
  children,
  className,
  asChild,
  onClick,
  ...props
}: DialogStackNextProps) => {
  const context = useContext(DialogStackContext);

  if (!context) {
    throw new Error('DialogStackNext must be used within a DialogStack');
  }

  const handleNext = () => {
    if (context.activeIndex < context.totalDialogs - 1) {
      context.setActiveIndex(context.activeIndex + 1);
    }
  };

  const handleClick: MouseEventHandler<HTMLButtonElement> = (e) => {
    handleNext();
    onClick?.(e);
  };

  if (asChild && children) {
    const child = children as ReactElement<{
      onClick: MouseEventHandler<HTMLButtonElement>;
      className?: string;
    }>;

    return cloneElement(child, {
      onClick: (e: MouseEvent<HTMLButtonElement>) => {
        handleNext();
        child.props.onClick?.(e);
      },
      className: cn(className, child.props.className),
      ...props
    });
  }

  return (
    <button
      className={cn(
        'inline-flex items-center justify-center whitespace-nowrap rounded-md font-medium text-sm ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
        className
      )}
      disabled={context.activeIndex >= context.totalDialogs - 1}
      onClick={handleClick}
      type="button"
      {...props}
    >
      {children || 'Next'}
    </button>
  );
};

export type DialogStackPreviousProps =
  ButtonHTMLAttributes<HTMLButtonElement> & {
    asChild?: boolean;
  };

export const DialogStackPrevious = ({
  children,
  className,
  asChild,
  onClick,
  ...props
}: DialogStackPreviousProps) => {
  const context = useContext(DialogStackContext);

  if (!context) {
    throw new Error('DialogStackPrevious must be used within a DialogStack');
  }

  const handlePrevious = () => {
    if (context.activeIndex > 0) {
      context.setActiveIndex(context.activeIndex - 1);
    }
  };

  const handleClick: MouseEventHandler<HTMLButtonElement> = (e) => {
    handlePrevious();
    onClick?.(e);
  };

  if (asChild && children) {
    const child = children as ReactElement<{
      onClick: MouseEventHandler<HTMLButtonElement>;
      className?: string;
    }>;

    return cloneElement(child, {
      onClick: (e: MouseEvent<HTMLButtonElement>) => {
        handlePrevious();
        child.props.onClick?.(e);
      },
      className: cn(className, child.props.className),
      ...props
    });
  }

  return (
    <button
      className={cn(
        'inline-flex items-center justify-center whitespace-nowrap rounded-md font-medium text-sm ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
        className
      )}
      disabled={context.activeIndex <= 0}
      onClick={handleClick}
      type="button"
      {...props}
    >
      {children || 'Previous'}
    </button>
  );
};

export const useDialogStack = () => {
  const context = useContext(DialogStackContext);
  if (!context) {
    throw new Error('useDialogStack must be used within a DialogStack');
  }
  return {
    activeIndex: context.activeIndex,
    setActiveIndex: context.setActiveIndex,
    isOpen: context.isOpen
  };
};
