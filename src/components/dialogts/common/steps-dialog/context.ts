'use client';

import * as React from 'react';
import type { Icon, IconWeight } from '@phosphor-icons/react';

export interface StepConfig {
  title: string;
  icon: Icon;
  iconWeight?: IconWeight;
  headerAction?: React.ReactNode;
  footer?: React.ReactNode;
  hideFooter?: boolean;
  showBackButton?: boolean;
  backLabel?: string;
  onBack?: () => void;
  nextLabel?: string;
  onNext?: () => undefined | boolean | Promise<undefined | boolean>;
  nextDisabled?: boolean;
  isLoading?: boolean;
  preventBack?: boolean;
}

export interface StepsDialogContextValue {
  dialogId: string;
  open: boolean;
  visualOpen: boolean;
  activeStep: number;
  setActiveStep: React.Dispatch<React.SetStateAction<number>>;
  totalSteps: number;
  setTotalSteps: React.Dispatch<React.SetStateAction<number>>;
  direction: number;
  goNext: () => void;
  goPrevious: () => void;
  isFirstStep: boolean;
  isLastStep: boolean;
  stepConfigs: Map<number, StepConfig>;
  registerStepConfig: (index: number, config: StepConfig) => void;
  unregisterStepConfig: (index: number) => void;
}

export const StepsDialogContext =
  React.createContext<StepsDialogContextValue | null>(null);

export const StepIndexContext = React.createContext<number>(0);

export function useStepsDialog() {
  const context = React.useContext(StepsDialogContext);
  if (!context) {
    throw new Error('useStepsDialog must be used within a StepsDialog');
  }

  return context;
}

export const INPUT_AUTOFOCUS_SELECTOR = 'input:not([type="hidden"]), textarea';

export const getFirstFocusableInput = (container: HTMLElement) => {
  const candidates = container.querySelectorAll<HTMLElement>(
    INPUT_AUTOFOCUS_SELECTOR
  );

  for (const candidate of candidates) {
    if (
      candidate.matches('[disabled], [hidden], [aria-hidden="true"]') ||
      candidate.tabIndex < 0
    ) {
      continue;
    }

    return candidate;
  }

  return null;
};

export const OVERLAY_ANIMATION = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.2, ease: 'easeInOut' as const }
};

export const LOADING_ANIMATION = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.2 }
};

export const CONTENT_ANIMATION = {
  initial: { opacity: 0, scale: 0.99 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.95 },
  transition: { duration: 0.2, ease: 'easeInOut' as const }
};
