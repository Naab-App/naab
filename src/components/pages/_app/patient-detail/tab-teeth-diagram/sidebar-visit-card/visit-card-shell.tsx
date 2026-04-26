import { type ReactNode, forwardRef, useLayoutEffect, useState } from 'react';
import { type HTMLMotionProps, motion } from 'motion/react';
import type { SidebarVisitsHook } from '@/hooks/pages/_app/patient-detail/sidebar-visits';
import { cn } from '@/utils/common/cn';

const VISIT_ENTRANCE_EASE = [0.2, 0.85, 0.35, 1] as const;
const VISIT_LAYOUT_TRANSITION = {
  duration: 0.38,
  ease: [0.16, 1, 0.3, 1] as const
};
const VISIT_HEIGHT_TRANSITION =
  'grid-template-rows 380ms cubic-bezier(0.16, 1, 0.3, 1)';
const VISIT_SCROLL_OFFSET_CLASS = 'scroll-mb-24';

interface VisitCardShellProps {
  visitId: string;
  visitRenderId: string;
  variant: 'standalone' | 'nested';
  shouldAnimate: boolean;
  shouldReduceMotion: boolean;
  allowOverflow?: boolean;
  visitRefs: SidebarVisitsHook['visitRefs'];
  children: ReactNode;
}

export const VisitCardShell = forwardRef<
  HTMLDivElement,
  VisitCardShellProps & Omit<HTMLMotionProps<'div'>, 'ref'>
>(function VisitCardShell(props, forwardedRef) {
  const {
    children,
    visitId,
    visitRenderId,
    variant,
    shouldAnimate,
    shouldReduceMotion,
    allowOverflow = false,
    visitRefs,
    className,
    style,
    ...restProps
  } = props;
  const [isEntered, setIsEntered] = useState(
    shouldReduceMotion || !shouldAnimate || variant === 'standalone'
  );

  useLayoutEffect(() => {
    if (variant !== 'nested' || shouldReduceMotion || !shouldAnimate) {
      setIsEntered(true);

      return;
    }

    setIsEntered(false);

    const rafId = window.requestAnimationFrame(() => {
      setIsEntered(true);
    });

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [variant, shouldAnimate, shouldReduceMotion, visitRenderId]);

  const setVisitRef = (el: HTMLDivElement | null) => {
    if (typeof forwardedRef === 'function') {
      forwardedRef(el);
    } else if (forwardedRef) {
      forwardedRef.current = el;
    }

    if (el) {
      visitRefs.current.set(visitId, el);
    } else {
      visitRefs.current.delete(visitId);
    }
  };

  const isNested = variant === 'nested';
  const nestedEntranceMotion = isNested && shouldAnimate && !shouldReduceMotion;

  return (
    <motion.div
      layout={variant === 'standalone'}
      initial={false}
      transition={VISIT_LAYOUT_TRANSITION}
      ref={setVisitRef}
      {...restProps}
      className={cn(
        className,
        VISIT_SCROLL_OFFSET_CLASS,
        isNested &&
          cn(
            allowOverflow
              ? 'relative z-10 grid overflow-visible'
              : 'grid overflow-hidden',
            isEntered ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
          )
      )}
      style={
        nestedEntranceMotion
          ? { ...style, transition: VISIT_HEIGHT_TRANSITION }
          : style
      }
    >
      {isNested ? (
        <div className="min-h-0">
          <motion.div
            initial={false}
            animate={
              nestedEntranceMotion
                ? isEntered
                  ? { opacity: 1, y: 0 }
                  : { opacity: 0, y: 18 }
                : { opacity: 1, y: 0 }
            }
            transition={
              shouldReduceMotion || !nestedEntranceMotion
                ? { duration: 0 }
                : {
                    duration: 0.38,
                    delay: isEntered ? 0.08 : 0,
                    ease: VISIT_ENTRANCE_EASE
                  }
            }
            className="flex min-h-full flex-col justify-end"
            style={
              nestedEntranceMotion
                ? { willChange: 'transform, opacity' }
                : undefined
            }
          >
            {children}
          </motion.div>
        </div>
      ) : (
        <motion.div
          initial={
            shouldReduceMotion
              ? false
              : shouldAnimate
                ? { opacity: 0, y: 14 }
                : false
          }
          animate={{ opacity: 1, y: 0 }}
          transition={
            shouldReduceMotion
              ? { duration: 0 }
              : shouldAnimate
                ? {
                    duration: 0.42,
                    ease: VISIT_ENTRANCE_EASE
                  }
                : {
                    duration: 0.32,
                    ease: VISIT_ENTRANCE_EASE
                  }
          }
          style={
            shouldAnimate ? { willChange: 'transform, opacity' } : undefined
          }
        >
          {children}
        </motion.div>
      )}
    </motion.div>
  );
});
