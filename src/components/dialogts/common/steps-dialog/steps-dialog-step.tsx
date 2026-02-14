'use client';

import * as React from 'react';
import type { Icon, IconWeight } from '@phosphor-icons/react';
import {
  StepIndexContext,
  StepsDialogContext
} from '@/components/dialogts/common/steps-dialog/context';
import { cn } from '@/utils/common/cn';

interface StepsDialogStepProps extends React.HTMLAttributes<HTMLDivElement> {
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
  children: React.ReactNode;
}

export function StepsDialogStep(props: StepsDialogStepProps) {
  const context = React.useContext(StepsDialogContext);
  const stepIndex = React.useContext(StepIndexContext);

  const registerStepConfig = context?.registerStepConfig;
  const unregisterStepConfig = context?.unregisterStepConfig;

  React.useLayoutEffect(() => {
    if (!registerStepConfig) return;

    registerStepConfig(stepIndex, {
      title: props.title,
      icon: props.icon,
      iconWeight: props.iconWeight,
      headerAction: props.headerAction,
      footer: props.footer,
      hideFooter: props.hideFooter,
      showBackButton: props.showBackButton,
      backLabel: props.backLabel,
      onBack: props.onBack,
      nextLabel: props.nextLabel,
      onNext: props.onNext,
      nextDisabled: props.nextDisabled,
      isLoading: props.isLoading,
      preventBack: props.preventBack
    });
  }, [
    registerStepConfig,
    stepIndex,
    props.title,
    props.icon,
    props.iconWeight,
    props.headerAction,
    props.footer,
    props.hideFooter,
    props.showBackButton,
    props.backLabel,
    props.onBack,
    props.nextLabel,
    props.onNext,
    props.nextDisabled,
    props.isLoading,
    props.preventBack
  ]);

  React.useEffect(() => {
    return () => {
      unregisterStepConfig?.(stepIndex);
    };
  }, [unregisterStepConfig, stepIndex]);

  return (
    <div data-slot="steps-dialog-step" className={cn('', props.className)}>
      {props.children}
    </div>
  );
}
