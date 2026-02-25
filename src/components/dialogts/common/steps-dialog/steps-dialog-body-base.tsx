'use client';

import * as React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { StepsDialogContext } from '@/components/dialogts/common/steps-dialog/context';
import { createStepsDialogSlideVariants } from '@/components/dialogts/common/steps-dialog/steps-dialog-slide-variants';
import { useDirection } from '@/hooks/common/use-direction';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { cn } from '@/utils/common/cn';

export interface StepsDialogBodyProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export function StepsDialogBody(props: StepsDialogBodyProps) {
  const context = React.useContext(StepsDialogContext);
  const childrenArray = React.Children.toArray(props.children);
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

  return (
    <div
      data-slot="steps-dialog-body"
      className={cn('overflow-hidden', props.className)}
    >
      <AnimatePresence mode="wait" initial={false} custom={stepDirection}>
        <motion.div
          key={activeStep}
          custom={stepDirection}
          variants={reduceMotion ? undefined : slideVariants}
          initial={reduceMotion ? false : 'enter'}
          animate={reduceMotion ? { opacity: 1 } : 'center'}
          exit={reduceMotion ? { opacity: 1 } : 'exit'}
          transition={
            reduceMotion
              ? { duration: 0 }
              : { duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }
          }
        >
          {childrenArray[activeStep]}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
