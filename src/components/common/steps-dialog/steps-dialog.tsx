'use client';

import * as React from 'react';

import * as DialogPrimitive from '@radix-ui/react-dialog';

import {
  CONTENT_ANIMATION,
  type StepConfig,
  StepsDialogContext
} from './context';
import { useOpenDialogsStore } from '@/stores/open-dialogs';

interface StepsDialogProps
  extends React.ComponentProps<typeof DialogPrimitive.Root> {
  defaultStep?: number;
}

const EXIT_ANIMATION_DURATION =
  (CONTENT_ANIMATION.transition.duration ?? 0.2) * 1000;

export function StepsDialog(props: StepsDialogProps) {
  const defaultStep = props.defaultStep ?? 0;
  const isControlled = props.open !== undefined;
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(
    props.defaultOpen ?? false
  );
  const [activeStep, setActiveStep] = React.useState(defaultStep);
  const [totalSteps, setTotalSteps] = React.useState(0);
  const [direction, setDirection] = React.useState(1);
  const stepConfigsRef = React.useRef<Map<number, StepConfig>>(new Map());
  const [updateCount, forceUpdate] = React.useReducer((x) => x + 1, 0);
  const dialogId = React.useId();
  const dialogIdRef = React.useRef(`steps-dialog-${dialogId}`);

  const open = isControlled ? props.open : uncontrolledOpen;

  // Track open state in the global store
  React.useEffect(() => {
    const { register, unregister } = useOpenDialogsStore.getState();
    if (open) {
      register(dialogIdRef.current);
    } else {
      unregister(dialogIdRef.current);
    }
    return () => {
      unregister(dialogIdRef.current);
    };
  }, [open]);

  // Delayed open state for Radix Root to allow exit animation to complete
  const [delayedRootOpen, setDelayedRootOpen] = React.useState(open ?? false);

  React.useEffect(() => {
    if (open) {
      // When opening, immediately sync the Root
      setDelayedRootOpen(true);
    } else {
      // When closing, delay the Root close to allow exit animation
      const timer = setTimeout(() => {
        setDelayedRootOpen(false);
      }, EXIT_ANIMATION_DURATION);
      return () => clearTimeout(timer);
    }
  }, [open]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!isControlled) setUncontrolledOpen(nextOpen);
    props.onOpenChange?.(nextOpen);
    if (!nextOpen) {
      setTimeout(() => setActiveStep(defaultStep), EXIT_ANIMATION_DURATION);
    }
  };

  const goNext = React.useCallback(() => {
    setDirection(1);
    setActiveStep((prev) => Math.min(prev + 1, totalSteps - 1));
  }, [totalSteps]);

  const goPrevious = React.useCallback(() => {
    setDirection(-1);
    setActiveStep((prev) => Math.max(prev - 1, 0));
  }, []);

  const registerStepConfig = React.useCallback(
    (index: number, config: StepConfig) => {
      const existing = stepConfigsRef.current.get(index);
      const hasChanged =
        !existing ||
        existing.title !== config.title ||
        existing.icon !== config.icon ||
        existing.iconWeight !== config.iconWeight ||
        existing.hideFooter !== config.hideFooter ||
        existing.showBackButton !== config.showBackButton ||
        existing.backLabel !== config.backLabel ||
        existing.nextLabel !== config.nextLabel ||
        existing.nextDisabled !== config.nextDisabled ||
        existing.isLoading !== config.isLoading ||
        existing.preventBack !== config.preventBack;

      stepConfigsRef.current.set(index, config);

      if (hasChanged) {
        forceUpdate();
      }
    },
    [forceUpdate]
  );

  const unregisterStepConfig = React.useCallback((index: number) => {
    stepConfigsRef.current.delete(index);
  }, []);

  const isFirstStep = activeStep <= 0;
  const isLastStep = activeStep >= totalSteps - 1;

  const contextValue = React.useMemo(
    () => ({
      open: open ?? false,
      visualOpen: delayedRootOpen,
      activeStep,
      setActiveStep,
      totalSteps,
      setTotalSteps,
      direction,
      goNext,
      goPrevious,
      isFirstStep,
      isLastStep,
      stepConfigs: stepConfigsRef.current,
      registerStepConfig,
      unregisterStepConfig
    }),
    [
      open,
      delayedRootOpen,
      activeStep,
      totalSteps,
      direction,
      goNext,
      goPrevious,
      isFirstStep,
      isLastStep,
      registerStepConfig,
      unregisterStepConfig,
      updateCount
    ]
  );

  return (
    <StepsDialogContext.Provider value={contextValue}>
      <DialogPrimitive.Root
        data-slot="steps-dialog"
        open={delayedRootOpen}
        onOpenChange={handleOpenChange}
      >
        {props.children}
      </DialogPrimitive.Root>
    </StepsDialogContext.Provider>
  );
}
