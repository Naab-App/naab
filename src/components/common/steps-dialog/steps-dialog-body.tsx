'use client';

import * as React from 'react';

import { AnimatePresence, motion } from 'motion/react';

import { useDirection } from '@/hooks/common';
import { cn } from '@/utils/common';

import { StepIndexContext, StepsDialogContext } from './context';

interface StepsDialogBodyProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export function StepsDialogBody(props: StepsDialogBodyProps) {
  const context = React.useContext(StepsDialogContext);
  const childrenArray = React.Children.toArray(props.children);
  const dir = useDirection();
  const isRtl = dir === 'rtl';

  React.useEffect(() => {
    context?.setTotalSteps(childrenArray.length);
  }, [childrenArray.length, context]);

  const activeStep = context?.activeStep ?? 0;
  const direction = context?.direction ?? 1;

  const slideVariants = {
    enter: (d: number) => ({
      x: isRtl ? (d > 0 ? '-100%' : '100%') : d > 0 ? '100%' : '-100%',
      opacity: 0
    }),
    center: {
      x: 0,
      opacity: 1
    },
    exit: (d: number) => ({
      x: isRtl ? (d > 0 ? '100%' : '-100%') : d > 0 ? '-100%' : '100%',
      opacity: 0
    })
  };

  return (
    <div
      data-slot="steps-dialog-body"
      className={cn('overflow-hidden', props.className)}
    >
      <AnimatePresence mode="wait" initial={false} custom={direction}>
        <motion.div
          key={activeStep}
          custom={direction}
          variants={slideVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
        >
          {childrenArray[activeStep]}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export function StepsDialogBodyWithIndexProvider(props: StepsDialogBodyProps) {
  const context = React.useContext(StepsDialogContext);
  const childrenArray = React.Children.toArray(props.children);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const measureRef = React.useRef<HTMLDivElement>(null);
  const [height, setHeight] = React.useState<number | 'auto'>('auto');
  const [isAnimating, setIsAnimating] = React.useState(false);
  const dir = useDirection();
  const isRtl = dir === 'rtl';

  React.useEffect(() => {
    context?.setTotalSteps(childrenArray.length);
  }, [childrenArray.length, context]);

  const activeStep = context?.activeStep ?? 0;
  const direction = context?.direction ?? 1;

  const measureHeight = React.useCallback(() => {
    if (measureRef.current) {
      const newHeight = measureRef.current.offsetHeight;
      if (newHeight > 0) {
        setHeight(newHeight);
      }
    }
  }, []);

  React.useLayoutEffect(() => {
    if (activeStep < 0) {
      return;
    }
    measureHeight();
  }, [activeStep, measureHeight]);

  React.useEffect(() => {
    if (!measureRef.current) return;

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

  const slideVariants = {
    enter: (d: number) => ({
      x: isRtl ? (d > 0 ? '-100%' : '100%') : d > 0 ? '100%' : '-100%',
      opacity: 0
    }),
    center: {
      x: 0,
      opacity: 1
    },
    exit: (d: number) => ({
      x: isRtl ? (d > 0 ? '100%' : '-100%') : d > 0 ? '-100%' : '100%',
      opacity: 0
    })
  };

  return (
    <motion.div
      ref={containerRef}
      data-slot="steps-dialog-body"
      className={cn('overflow-hidden', props.className)}
      animate={{ height }}
      transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
    >
      <AnimatePresence
        mode="popLayout"
        initial={false}
        custom={direction}
        onExitComplete={() => {
          setIsAnimating(false);
          measureHeight();
        }}
      >
        <motion.div
          key={activeStep}
          ref={measureRef}
          custom={direction}
          variants={slideVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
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
