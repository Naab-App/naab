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
  measureKey?: string | number;
}

const INSTANT_TRANSITION = { duration: 0 } as const;

function measureStepNaturalHeight(inner: HTMLElement) {
  const body = inner.querySelector<HTMLElement>(
    '[data-slot="steps-dialog-body"]'
  );

  if (!body) {
    return inner.offsetHeight;
  }

  let nextHeight = 0;

  for (const child of Array.from(inner.children) as HTMLElement[]) {
    const position = window.getComputedStyle(child).position;
    if (position === 'absolute' || position === 'fixed') {
      continue;
    }

    if (child === body || child.contains(body)) {
      const naturalBody = Math.max(body.scrollHeight, body.offsetHeight);
      const offset =
        child === body ? 0 : child.offsetHeight - body.offsetHeight;
      nextHeight += naturalBody + Math.max(offset, 0);
    } else {
      nextHeight += child.offsetHeight;
    }
  }

  return nextHeight;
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
  const open = context?.open ?? false;
  const setStepTransitioning = context?.setStepTransitioning;
  const slideVariants = createStepsDialogSlideVariants(isRtl);

  const isAnimatingRef = React.useRef(isAnimating);
  isAnimatingRef.current = isAnimating;

  const measureHeight = React.useCallback(() => {
    if (!measureRef.current) {
      return;
    }

    const nextHeight = measureStepNaturalHeight(measureRef.current);
    if (nextHeight > 0) {
      setHeight(nextHeight);
    }
  }, []);

  const prevOpenRef = React.useRef(open);
  const prevMeasureKeyRef = React.useRef(props.measureKey);
  const [skipHeightAnimation, setSkipHeightAnimation] = React.useState(false);

  React.useLayoutEffect(() => {
    const didOpen = open && !prevOpenRef.current;
    const didContentChange =
      open &&
      props.measureKey !== undefined &&
      props.measureKey !== prevMeasureKeyRef.current;

    prevOpenRef.current = open;
    prevMeasureKeyRef.current = props.measureKey;

    if (!open || presentation !== 'dialog') {
      return;
    }

    if (didOpen || didContentChange) {
      setHeight('auto');
      setSkipHeightAnimation(true);

      return;
    }

    if (activeStep < 0) {
      return;
    }

    measureHeight();
  }, [activeStep, measureHeight, open, presentation, props.measureKey]);

  React.useLayoutEffect(() => {
    if (!open || presentation !== 'dialog' || height !== 'auto') {
      return;
    }

    const frameId = requestAnimationFrame(() => {
      measureHeight();
    });

    return () => {
      cancelAnimationFrame(frameId);
    };
  }, [activeStep, height, measureHeight, open, presentation, props.measureKey]);

  React.useEffect(() => {
    if (skipHeightAnimation && typeof height === 'number') {
      setSkipHeightAnimation(false);
    }
  }, [skipHeightAnimation, height]);

  React.useEffect(() => {
    if (presentation !== 'dialog' || !measureRef.current || !open) {
      return;
    }

    const inner = measureRef.current;
    const stepContent = inner.querySelector<HTMLElement>(
      '[data-slot="steps-dialog-step"]'
    );

    const resizeObserver = new ResizeObserver(() => {
      if (isAnimatingRef.current) {
        return;
      }

      measureHeight();
    });

    resizeObserver.observe(inner);
    if (stepContent) {
      resizeObserver.observe(stepContent);
    }

    return () => {
      resizeObserver.disconnect();
    };
  }, [activeStep, measureHeight, open, presentation, props.measureKey]);

  const defaultTransition = {
    duration: 0.3,
    ease: [0.25, 0.1, 0.25, 1] as const
  };
  const heightTransition = skipHeightAnimation
    ? INSTANT_TRANSITION
    : defaultTransition;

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
        setStepTransitioning?.(false);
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
        onAnimationStart={() => {
          setIsAnimating(true);
          setStepTransitioning?.(true);
        }}
        onAnimationComplete={() => {
          setIsAnimating(false);
          setStepTransitioning?.(false);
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
      transition={heightTransition}
    >
      {stepTransition}
    </motion.div>
  );
}
