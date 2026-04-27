'use client';

import * as React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  StepIndexContext,
  StepsDialogContext
} from '@/components/dialogts/common/steps-dialog/context';
import { createStepsDialogSlideVariants } from '@/components/dialogts/common/steps-dialog/steps-dialog-slide-variants';
import { useDirection } from '@/hooks/common/direction';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { cn } from '@/utils/common/cn';

interface StepsDialogBodyProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export function StepsDialogBodyWithIndexProvider(props: StepsDialogBodyProps) {
  const context = React.useContext(StepsDialogContext);
  const childrenArray = React.Children.toArray(props.children);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const measureRef = React.useRef<HTMLDivElement>(null);
  const [height, setHeight] = React.useState<number | 'auto'>('auto');
  const [isAnimating, setIsAnimating] = React.useState(false);
  const direction = useDirection();
  const isRtl = direction === 'rtl';

  React.useEffect(() => {
    context?.setTotalSteps(childrenArray.length);
  }, [childrenArray.length, context]);

  const activeStep = context?.activeStep ?? 0;
  const stepDirection = context?.direction ?? 1;
  const slideVariants = createStepsDialogSlideVariants(isRtl);
  const reduceMotion = useUserPreferencesStore(
    (s) => s.appearance.reduceMotion
  );

  const measureHeight = React.useCallback(() => {
    if (!measureRef.current) {
      return;
    }

    const nextHeight = measureRef.current.offsetHeight;
    if (nextHeight > 0) {
      setHeight(nextHeight);
    }
  }, []);

  React.useLayoutEffect(() => {
    if (activeStep >= 0) {
      measureHeight();
    }
  }, [activeStep, measureHeight]);

  React.useEffect(() => {
    if (!measureRef.current) {
      return;
    }

    const resizeObserver = new ResizeObserver(() => {
      if (!isAnimating) {
        measureHeight();
      }
    });

    resizeObserver.observe(measureRef.current);

    return () => {
      resizeObserver.disconnect();
    };
  }, [measureHeight, isAnimating]);

  const instantTransition = { duration: 0 };
  const defaultTransition = {
    duration: 0.3,
    ease: [0.25, 0.1, 0.25, 1] as const
  };

  return (
    <motion.div
      ref={containerRef}
      data-slot="steps-dialog-step-host"
      className={cn(
        'relative w-full overflow-hidden max-h-[95dvh] md:max-h-[85dvh]',
        props.className
      )}
      animate={{ height }}
      transition={reduceMotion ? instantTransition : defaultTransition}
    >
      <AnimatePresence
        mode="popLayout"
        initial={false}
        custom={stepDirection}
        onExitComplete={() => {
          setIsAnimating(false);
          measureHeight();
        }}
      >
        <motion.div
          key={activeStep}
          ref={measureRef}
          className="grid min-h-0 w-full max-h-[95dvh] grid-rows-[auto_minmax(0,1fr)_auto] md:max-h-[85dvh]"
          custom={stepDirection}
          variants={reduceMotion ? undefined : slideVariants}
          initial={reduceMotion ? false : 'enter'}
          animate={reduceMotion ? { opacity: 1 } : 'center'}
          exit={reduceMotion ? { opacity: 1 } : 'exit'}
          transition={reduceMotion ? instantTransition : defaultTransition}
          onAnimationStart={() => setIsAnimating(true)}
          onAnimationComplete={() => {
            setIsAnimating(false);
            measureHeight();
          }}
        >
          <StepIndexContext.Provider value={activeStep}>
            {childrenArray[activeStep]}
          </StepIndexContext.Provider>
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}
