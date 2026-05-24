'use client';

import * as React from 'react';
import type { Icon, IconWeight } from '@phosphor-icons/react';
import { ArrowLeftIcon, XIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { TruncateText } from '@/components/common/truncate-text';
import {
  LOADING_ANIMATION,
  StepIndexContext,
  StepsDialogContext
} from '@/components/dialogts/common/steps-dialog/context';
import { Button } from '@/components/ui/button';
import {
  DrawerClose,
  DrawerDescription,
  DrawerTitle
} from '@/components/ui/drawer';
import { useDialogSubmit } from '@/hooks/common/dialog-submit';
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

function StepsDialogTitle(props: {
  presentation: 'dialog' | 'drawer';
  children: React.ReactNode;
}) {
  const className =
    'min-w-0 flex-1 truncate text-lg leading-normal font-medium text-start';

  if (props.presentation === 'drawer') {
    return (
      <DrawerTitle data-slot="steps-dialog-title" className={className}>
        <TruncateText>{props.children}</TruncateText>
      </DrawerTitle>
    );
  }

  return (
    <DialogPrimitive.Title data-slot="steps-dialog-title" className={className}>
      <TruncateText>{props.children}</TruncateText>
    </DialogPrimitive.Title>
  );
}

function StepsDialogCloseButton(props: { presentation: 'dialog' | 'drawer' }) {
  const className =
    "ring-offset-background focus:ring-ring data-[state=open]:bg-accent data-[state=open]:text-muted-foreground shrink-0 rounded-xs opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

  if (props.presentation === 'drawer') {
    return (
      <DrawerClose data-slot="steps-dialog-close" className={className}>
        <XIcon className="size-5" />
        <span className="sr-only">Close</span>
      </DrawerClose>
    );
  }

  return (
    <DialogPrimitive.Close data-slot="steps-dialog-close" className={className}>
      <XIcon className="size-5" />
      <span className="sr-only">Close</span>
    </DialogPrimitive.Close>
  );
}

export function StepsDialogStep(props: StepsDialogStepProps) {
  const context = React.useContext(StepsDialogContext);
  const stepIndex = React.useContext(StepIndexContext);

  const registerStepConfig = context?.registerStepConfig;
  const unregisterStepConfig = context?.unregisterStepConfig;
  const presentation = context?.presentation ?? 'dialog';
  const open = context?.open ?? false;
  const activeStep = context?.activeStep ?? 0;
  const isActiveStep = stepIndex === activeStep;
  const isStepTransitioning = context?.isStepTransitioning ?? false;
  const isFirstStep = context?.isFirstStep ?? true;
  const goPrevious = context?.goPrevious;
  const goNext = context?.goNext;

  const iconWeight = props.iconWeight ?? 'duotone';
  const isLoading = props.isLoading ?? false;
  const showBackButton = props.showBackButton ?? true;
  const hideFooter = props.hideFooter ?? false;
  const backLabel = props.backLabel ?? 'Back';
  const nextLabel = props.nextLabel ?? 'Next';
  const nextDisabled = props.nextDisabled ?? false;
  const preventBack = props.preventBack ?? false;
  const shouldShowIcon = isFirstStep || preventBack;
  const IconComponent = props.icon;

  const handleBack = React.useCallback(() => {
    props.onBack?.();
    goPrevious?.();
  }, [goPrevious, props.onBack]);

  const handleNext = React.useCallback(async () => {
    if (isStepTransitioning) {
      return;
    }

    const result = props.onNext?.();
    const shouldAdvance = result instanceof Promise ? await result : result;
    if (shouldAdvance === false) {
      return;
    }
    goNext?.();
  }, [goNext, isStepTransitioning, props.onNext]);

  const isNextDisabled = React.useCallback(
    () => !props.onNext || nextDisabled || isLoading || isStepTransitioning,
    [isLoading, isStepTransitioning, nextDisabled, props.onNext]
  );

  useDialogSubmit({
    open: open && isActiveStep,
    onSubmit: handleNext,
    isDisabled: isNextDisabled
  });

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

  const footerSection = props.footer ? (
    <div className="shrink-0 bg-background">{props.footer}</div>
  ) : (
    !hideFooter && (
      <div className="flex shrink-0 flex-row gap-2 border-t border-border-default bg-background px-6 py-5">
        {showBackButton && !shouldShowIcon && (
          <Button
            type="button"
            variant="outline"
            size="xl"
            className="flex-1 text-base font-medium"
            disabled={isLoading}
            onClick={handleBack}
          >
            {backLabel}
          </Button>
        )}
        <Button
          type="button"
          variant="primary"
          size="xl"
          className="flex-1 text-base font-medium"
          disabled={nextDisabled || isLoading || isStepTransitioning}
          onClick={handleNext}
        >
          {nextLabel}
        </Button>
      </div>
    )
  );

  return (
    <>
      <div className="flex min-w-0 shrink-0 flex-row items-center gap-2 border-b border-border-subtle bg-background-base px-6 pt-0 pb-3 md:bg-background-surface md:pt-4">
        <button
          type="button"
          disabled={shouldShowIcon}
          className={cn(
            'relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-background-base p-2 transition-colors',
            !shouldShowIcon && 'cursor-pointer hover:bg-secondary-hover/50',
            shouldShowIcon && 'cursor-default'
          )}
          onClick={handleBack}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {shouldShowIcon && (
              <motion.div
                key={`icon-${IconComponent.displayName || IconComponent.name || 'default'}`}
                className="absolute inset-0 flex items-center justify-center"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.12, ease: 'easeInOut' }}
              >
                <IconComponent size={24} weight={iconWeight} />
              </motion.div>
            )}
            {!shouldShowIcon && (
              <motion.div
                key="back"
                className="absolute inset-0 flex items-center justify-center"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.12, ease: 'easeInOut' }}
              >
                <ArrowLeftIcon
                  size={24}
                  weight="regular"
                  className="rtl:rotate-180"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </button>
        <StepsDialogTitle presentation={presentation}>
          {props.title}
        </StepsDialogTitle>
        {presentation === 'drawer' ? (
          <DrawerDescription className="sr-only">
            {props.title}
          </DrawerDescription>
        ) : (
          <DialogPrimitive.Description className="sr-only">
            {props.title}
          </DialogPrimitive.Description>
        )}
        {props.headerAction}
        <StepsDialogCloseButton presentation={presentation} />
      </div>
      <div
        data-slot="steps-dialog-body"
        data-vaul-no-drag=""
        className={cn(
          'hide-scrollbar min-h-0 overflow-x-hidden overflow-y-auto',
          props.className
        )}
      >
        <div data-slot="steps-dialog-step">{props.children}</div>
      </div>
      {footerSection}
      <AnimatePresence>
        {isLoading && (
          <motion.div
            className={cn(
              'absolute inset-0 z-20 flex items-center justify-center bg-background/60',
              presentation === 'dialog' ? 'rounded-3xl' : 'rounded-t-2xl',
              'backdrop-blur-sm'
            )}
            layout={false}
            initial={LOADING_ANIMATION.initial}
            animate={LOADING_ANIMATION.animate}
            exit={LOADING_ANIMATION.exit}
            transition={LOADING_ANIMATION.transition}
          >
            <LoadingSpinner color="primary" size="sm" removePadding />
            <span className="sr-only">Loading</span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
