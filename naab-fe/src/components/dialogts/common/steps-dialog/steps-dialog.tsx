'use client';

import * as React from 'react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import {
  type StepConfig,
  StepsDialogContext,
  type StepsDialogPresentation
} from '@/components/dialogts/common/steps-dialog/context';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useDialogToastLayerRegistration } from '@/hooks/common/dialog-toast-layer-registration';

interface StepsDialogProps extends React.ComponentProps<
  typeof DialogPrimitive.Root
> {
  defaultStep?: number;
  disableAnimations?: boolean;
}

const CONTENT_EXIT_ANIMATION_DURATION = 150;

export function StepsDialog(props: StepsDialogProps) {
  const {
    defaultStep: defaultStepProp,
    disableAnimations = false,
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
  const [isStepTransitioning, setStepTransitioning] = React.useState(false);
  const stepConfigsRef = React.useRef<Map<number, StepConfig>>(new Map());
  const [configVersion, forceUpdate] = React.useReducer((x) => x + 1, 0);
  const dialogId = React.useId();
  const dialogIdRef = React.useRef(`steps-dialog-${dialogId}`);
  const { isMobile } = useBreakpoint();
  const presentation: StepsDialogPresentation = isMobile ? 'drawer' : 'dialog';

  const open = isControlled ? openProp : uncontrolledOpen;
  const exitAnimationDuration = disableAnimations
    ? 0
    : CONTENT_EXIT_ANIMATION_DURATION;

  const [delayedRootOpen, setDelayedRootOpen] = React.useState(open ?? false);
  const [isClosing, setIsClosing] = React.useState(false);
  const closeTimeoutRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  const effectiveOpen = (open ?? false) && !isClosing;
  const rootOpen = effectiveOpen || delayedRootOpen;

  const clearCloseTimeout = React.useCallback(() => {
    if (closeTimeoutRef.current !== null) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  }, []);

  const handleOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      if (nextOpen && typeof document !== 'undefined') {
        const activeElement = document.activeElement;
        if (activeElement instanceof HTMLElement) {
          activeElement.blur();
        }
      }
      if (nextOpen) {
        clearCloseTimeout();
        setIsClosing(false);
        if (!isControlled) setUncontrolledOpen(true);
        onOpenChange?.(true);
      } else {
        clearCloseTimeout();
        setIsClosing(true);
        closeTimeoutRef.current = setTimeout(() => {
          closeTimeoutRef.current = null;
          setIsClosing(false);
          if (!isControlled) setUncontrolledOpen(false);
          onOpenChange?.(false);
          setActiveStep(defaultStep);
        }, exitAnimationDuration);
      }
    },
    [
      clearCloseTimeout,
      defaultStep,
      exitAnimationDuration,
      isControlled,
      onOpenChange
    ]
  );

  const closeDialog = React.useCallback(() => {
    handleOpenChange(false);
  }, [handleOpenChange]);

  useDialogToastLayerRegistration(
    effectiveOpen,
    dialogIdRef.current,
    closeDialog
  );

  React.useEffect(() => {
    if (effectiveOpen) {
      setDelayedRootOpen(true);
    } else {
      const timer = setTimeout(() => {
        setDelayedRootOpen(false);
      }, exitAnimationDuration);

      return () => clearTimeout(timer);
    }
  }, [effectiveOpen, exitAnimationDuration]);

  React.useLayoutEffect(() => {
    if (!open) {
      return;
    }

    clearCloseTimeout();
    setIsClosing(false);
    setActiveStep(defaultStep);
    setDirection(1);
    setStepTransitioning(false);
  }, [clearCloseTimeout, defaultStep, open]);

  React.useEffect(() => {
    return () => {
      clearCloseTimeout();
    };
  }, [clearCloseTimeout]);

  React.useEffect(() => {
    if (open) {
      return;
    }

    const timer = setTimeout(() => {
      setActiveStep(defaultStep);
      setDirection(1);
    }, exitAnimationDuration);

    return () => clearTimeout(timer);
  }, [defaultStep, exitAnimationDuration, open]);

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

    setActiveStep((prev) => Math.min(Math.max(prev, 0), totalSteps - 1));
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
      visualOpen: rootOpen,
      onClose: closeDialog,
      disableAnimations,
      activeStep,
      setActiveStep,
      totalSteps,
      setTotalSteps,
      direction,
      goNext,
      goPrevious,
      isFirstStep,
      isLastStep,
      isStepTransitioning,
      setStepTransitioning,
      stepConfigs: stepConfigsRef.current,
      registerStepConfig,
      unregisterStepConfig
    }),
    [
      configVersion,
      presentation,
      effectiveOpen,
      rootOpen,
      disableAnimations,
      activeStep,
      totalSteps,
      direction,
      goNext,
      goPrevious,
      isFirstStep,
      isLastStep,
      isStepTransitioning,
      setStepTransitioning,
      registerStepConfig,
      unregisterStepConfig,
      closeDialog
    ]
  );

  return (
    <StepsDialogContext.Provider value={contextValue}>
      <DialogPrimitive.Root
        data-slot="steps-dialog"
        open={effectiveOpen}
        onOpenChange={handleOpenChange}
      >
        {children}
      </DialogPrimitive.Root>
    </StepsDialogContext.Provider>
  );
}
