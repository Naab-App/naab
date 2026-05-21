'use client';

import * as React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  StepIndexContext,
  StepsDialogContext
} from '@/components/dialogts/common/steps-dialog/context';
import { createStepsDialogSlideVariants } from '@/components/dialogts/common/steps-dialog/steps-dialog-slide-variants';
import { useDirection } from '@/hooks/common/direction';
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
  const presentation = context?.presentation ?? 'dialog';
  const slideVariants = createStepsDialogSlideVariants(isRtl);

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
    if (presentation !== 'dialog' || activeStep < 0) {
      return;
    }

    measureHeight();
  }, [activeStep, measureHeight, presentation]);

  React.useEffect(() => {
    if (presentation !== 'dialog' || !measureRef.current) {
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
  }, [measureHeight, isAnimating, presentation]);

  const defaultTransition = {
    duration: 0.3,
    ease: [0.25, 0.1, 0.25, 1] as const
  };

  const stepHostClassName = cn(
    'relative w-full',
    presentation === 'dialog' &&
      'overflow-hidden max-h-[95dvh] md:max-h-[85dvh]',
    props.className
  );
  const stepSurfaceClassName = cn(
    'grid min-h-0 w-full grid-rows-[auto_minmax(0,1fr)_auto]',
    presentation === 'dialog' && 'max-h-[95dvh] md:max-h-[85dvh]'
  );

  const stepTransition = (
    <AnimatePresence
      mode="popLayout"
      initial={false}
      custom={stepDirection}
      onExitComplete={() => {
        setIsAnimating(false);
        if (presentation === 'dialog') {
          measureHeight();
        }
      }}
    >
      <motion.div
        key={activeStep}
        ref={presentation === 'dialog' ? measureRef : undefined}
        className={stepSurfaceClassName}
        custom={stepDirection}
        variants={slideVariants}
        initial="enter"
        animate="center"
        exit="exit"
        transition={defaultTransition}
        onAnimationStart={() => setIsAnimating(true)}
        onAnimationComplete={() => {
          setIsAnimating(false);
          if (presentation === 'dialog') {
            measureHeight();
          }
        }}
      >
        <StepIndexContext.Provider value={activeStep}>
          {childrenArray[activeStep]}
        </StepIndexContext.Provider>
      </motion.div>
    </AnimatePresence>
  );

  if (presentation === 'drawer') {
    return (
      <div
        ref={containerRef}
        data-slot="steps-dialog-step-host"
        className={stepHostClassName}
      >
        {stepTransition}
      </div>
    );
  }

  return (
    <motion.div
      ref={containerRef}
      data-slot="steps-dialog-step-host"
      className={stepHostClassName}
      animate={{ height }}
      transition={defaultTransition}
    >
      {stepTransition}
    </motion.div>
  );
}
