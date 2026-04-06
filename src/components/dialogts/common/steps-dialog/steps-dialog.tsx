'use client';

import * as React from 'react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import {
  CONTENT_ANIMATION,
  type StepConfig,
  type StepsDialogPresentation,
  StepsDialogContext
} from '@/components/dialogts/common/steps-dialog/context';
import { Drawer } from '@/components/ui/drawer';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useDialogsStore } from '@/stores/dialogs/store';

interface StepsDialogProps extends React.ComponentProps<
  typeof DialogPrimitive.Root
> {
  defaultStep?: number;
}

const EXIT_ANIMATION_DURATION =
  (CONTENT_ANIMATION.transition.duration ?? 0.2) * 1000;

export function StepsDialog(props: StepsDialogProps) {
  const {
    defaultStep: defaultStepProp,
    open: openProp,
    defaultOpen,
    onOpenChange,
    children
  } = props;
  const defaultStep = defaultStepProp ?? 0;
  const isControlled = openProp !== undefined;
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(
    defaultOpen ?? false
  );
  const [activeStep, setActiveStep] = React.useState(defaultStep);
  const [totalSteps, setTotalSteps] = React.useState(0);
  const [direction, setDirection] = React.useState(1);
  const stepConfigsRef = React.useRef<Map<number, StepConfig>>(new Map());
  const [, forceUpdate] = React.useReducer((x) => x + 1, 0);
  const dialogId = React.useId();
  const dialogIdRef = React.useRef(`steps-dialog-${dialogId}`);
  const { isMobile } = useBreakpoint();
  const presentation: StepsDialogPresentation = isMobile ? 'drawer' : 'dialog';

  const open = isControlled ? openProp : uncontrolledOpen;

  const [delayedRootOpen, setDelayedRootOpen] = React.useState(open ?? false);
  const [isClosing, setIsClosing] = React.useState(false);

  const effectiveOpen = (open ?? false) && !isClosing;

  const handleOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      if (nextOpen && typeof document !== 'undefined') {
        const activeElement = document.activeElement;
        if (activeElement instanceof HTMLElement) {
          activeElement.blur();
        }
      }
      if (nextOpen) {
        setIsClosing(false);
        if (!isControlled) setUncontrolledOpen(true);
        onOpenChange?.(true);
      } else {
        setIsClosing(true);
        setTimeout(() => {
          setIsClosing(false);
          if (!isControlled) setUncontrolledOpen(false);
          onOpenChange?.(false);
          setActiveStep(defaultStep);
        }, EXIT_ANIMATION_DURATION);
      }
    },
    [isControlled, onOpenChange, defaultStep]
  );

  const closeDialog = React.useCallback(() => {
    handleOpenChange(false);
  }, [handleOpenChange]);

  React.useEffect(() => {
    const dialogId = dialogIdRef.current;
    const { registerDialog, unregisterDialog } = useDialogsStore.getState();
    if (effectiveOpen) {
      registerDialog(dialogId, closeDialog);
    } else {
      unregisterDialog(dialogId);
    }

    return () => {
      unregisterDialog(dialogId);
    };
  }, [effectiveOpen, closeDialog]);

  React.useEffect(() => {
    if (effectiveOpen) {
      setDelayedRootOpen(true);
    } else {
      const timer = setTimeout(() => {
        setDelayedRootOpen(false);
      }, EXIT_ANIMATION_DURATION);

      return () => clearTimeout(timer);
    }
  }, [effectiveOpen]);

  const goNext = React.useCallback(() => {
    setDirection(1);
    setActiveStep((prev) => {
      if (totalSteps <= 0) {
        return prev;
      }

      return Math.min(prev + 1, totalSteps - 1);
    });
  }, [totalSteps]);

  const goPrevious = React.useCallback(() => {
    setDirection(-1);
    setActiveStep((prev) => Math.max(prev - 1, 0));
  }, []);

  React.useEffect(() => {
    if (totalSteps <= 0) {
      return;
    }

    setActiveStep((prev) =>
      Math.min(Math.max(prev, 0), totalSteps - 1)
    );
  }, [totalSteps]);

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
    []
  );

  const unregisterStepConfig = React.useCallback((index: number) => {
    stepConfigsRef.current.delete(index);
  }, []);

  const isFirstStep = activeStep <= 0;
  const isLastStep = activeStep >= totalSteps - 1;

  const contextValue = React.useMemo(
    () => ({
      dialogId: dialogIdRef.current,
      presentation,
      open: effectiveOpen,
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
      presentation,
      effectiveOpen,
      delayedRootOpen,
      activeStep,
      totalSteps,
      direction,
      goNext,
      goPrevious,
      isFirstStep,
      isLastStep,
      registerStepConfig,
      unregisterStepConfig
    ]
  );

  return (
    <StepsDialogContext.Provider value={contextValue}>
      {presentation === 'drawer' ? (
        <Drawer
          data-slot="steps-dialog"
          open={effectiveOpen}
          onOpenChange={handleOpenChange}
        >
          {children}
        </Drawer>
      ) : (
        <DialogPrimitive.Root
          data-slot="steps-dialog"
          open={delayedRootOpen}
          onOpenChange={handleOpenChange}
        >
          {children}
        </DialogPrimitive.Root>
      )}
    </StepsDialogContext.Provider>
  );
}
