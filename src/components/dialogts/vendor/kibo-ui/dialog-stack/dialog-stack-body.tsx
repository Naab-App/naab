'use client';

import type { MouseEventHandler, ReactElement } from 'react';
import {
  Children,
  cloneElement,
  useCallback,
  useContext,
  useState
} from 'react';
import {
  AnimatePresence,
  type HTMLMotionProps,
  motion,
  useMotionValue
} from 'motion/react';
import { Portal } from 'radix-ui';
import {
  CONTENT_ANIMATION,
  type DialogStackChildProps,
  DialogStackContext
} from '@/components/dialogts/vendor/kibo-ui/dialog-stack/dialog-stack-context';
import { FloatingLayerProvider } from '@/components/ui/floating-layer';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useDirection } from '@/hooks/common/use-direction';
import { useSwipeToDismiss } from '@/hooks/common/use-swipe-to-dismiss';
import { cn } from '@/utils/common/cn';

export type DialogStackBodyProps = Omit<
  HTMLMotionProps<'div'>,
  'children' | 'ref'
> & {
  children:
    | ReactElement<DialogStackChildProps>[]
    | ReactElement<DialogStackChildProps>;
};

export function DialogStackBody(props: DialogStackBodyProps) {
  const { children, className, style, ...bodyProps } = props;
  const context = useContext(DialogStackContext);
  const { isMobile } = useBreakpoint();
  const direction = useDirection();
  const motionValue = useMotionValue(0);
  const [totalDialogs, setTotalDialogs] = useState(Children.count(children));
  const [heights, setHeights] = useState<number[]>([]);
  const [floatingLayerContainer, setFloatingLayerContainer] =
    useState<HTMLDivElement | null>(null);

  const setHeight = useCallback((index: number, height: number) => {
    setHeights((prev) => {
      const nextHeight = Math.max(0, Math.round(height));
      const currentHeight = prev[index];

      if (currentHeight === nextHeight || index < 0) {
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
              {...bodyProps}
            >
              <div
                ref={setFloatingLayerContainer}
                data-slot="dialog-stack-floating-layer"
                className="pointer-events-none fixed inset-0 z-60"
              />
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
                <FloatingLayerProvider container={floatingLayerContainer}>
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
                </FloatingLayerProvider>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </Portal.Root>
    </DialogStackContext.Provider>
  );
}
