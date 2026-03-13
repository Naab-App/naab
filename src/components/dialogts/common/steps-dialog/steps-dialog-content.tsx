'use client';

import * as React from 'react';
import { ArrowLeftIcon, XIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { TruncateText } from '@/components/common/truncate-text';
import {
  LOADING_ANIMATION,
  type StepConfig,
  StepsDialogContext,
  getFirstFocusableInput
} from '@/components/dialogts/common/steps-dialog/context';
import { StepsDialogOverlay } from '@/components/dialogts/common/steps-dialog/steps-dialog-overlay';
import { StepsDialogPortal } from '@/components/dialogts/common/steps-dialog/steps-dialog-portal';
import { Button } from '@/components/ui/button';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useDialogSubmit } from '@/hooks/common/use-dialog-submit';
import { useDirection } from '@/hooks/common/use-direction';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { canAutoFocus } from '@/utils/common/can-auto-focus';
import { cn } from '@/utils/common/cn';

const REDUCED_LOADING_ANIMATION = {
  initial: { opacity: 1 },
  animate: { opacity: 1 },
  exit: { opacity: 1 },
  transition: { duration: 0 }
};

interface StepsDialogContentProps extends React.ComponentProps<
  typeof DialogPrimitive.Content
> {
  showCloseButton?: boolean;
  maxWidth?: string;
  children: React.ReactNode;
}

export function StepsDialogContent(props: StepsDialogContentProps) {
  const {
    showCloseButton: showCloseButtonProp,
    maxWidth: maxWidthProp,
    className,
    style,
    children,
    onOpenAutoFocus,
    ['aria-describedby']: ariaDescribedBy = undefined
  } = props;
  const showCloseButton = showCloseButtonProp ?? true;
  const maxWidth = maxWidthProp ?? 'md:max-w-[500px]';

  const context = React.useContext(StepsDialogContext);
  const dialogId = context?.dialogId ?? '';
  const open = context?.open ?? false;
  const visualOpen = context?.visualOpen ?? false;
  const { isMobile } = useBreakpoint();
  const direction = useDirection();
  const reduceMotion = useUserPreferencesStore(
    (s) => s.appearance.reduceMotion
  );
  const activeStep = context?.activeStep ?? 0;
  const isFirstStep = context?.isFirstStep ?? true;
  const stepConfigs = context?.stepConfigs ?? new Map();
  const goPrevious = context?.goPrevious;
  const goNext = context?.goNext;

  const activeConfig = stepConfigs.get(activeStep);

  const configCacheRef = React.useRef<Map<number, StepConfig>>(new Map());
  const [displayConfig, setDisplayConfig] = React.useState<StepConfig | null>(
    activeConfig ?? null
  );

  React.useLayoutEffect(() => {
    if (activeConfig) {
      configCacheRef.current.set(activeStep, activeConfig);
    }
  }, [activeConfig, activeStep]);

  React.useLayoutEffect(() => {
    const cachedConfig = configCacheRef.current.get(activeStep) ?? null;
    setDisplayConfig(activeConfig ?? cachedConfig);
  }, [activeConfig, activeStep]);

  const effectiveConfig = displayConfig;

  const handleNext = React.useCallback(async () => {
    const result = effectiveConfig?.onNext?.();
    if (result instanceof Promise) {
      const shouldAdvance = await result;
      if (shouldAdvance === false) return;
    } else if (result === false) {
      return;
    }
    goNext?.();
  }, [effectiveConfig, goNext]);

  const isNextDisabled = React.useCallback(
    () =>
      !effectiveConfig?.onNext ||
      (effectiveConfig?.nextDisabled ?? false) ||
      (effectiveConfig?.isLoading ?? false),
    [effectiveConfig]
  );

  useDialogSubmit({
    open,
    onSubmit: handleNext,
    isDisabled: isNextDisabled
  });

  const displayIcon = effectiveConfig?.icon;
  const displayIconWeight = effectiveConfig?.iconWeight ?? 'duotone';
  const isLoading = effectiveConfig?.isLoading ?? false;
  const showBackButton = effectiveConfig?.showBackButton ?? true;
  const hideFooter = effectiveConfig?.hideFooter ?? false;
  const backLabel = effectiveConfig?.backLabel ?? 'Back';
  const nextLabel = effectiveConfig?.nextLabel ?? 'Next';
  const nextDisabled = effectiveConfig?.nextDisabled ?? false;
  const preventBack = effectiveConfig?.preventBack ?? false;
  const shouldShowIcon = isFirstStep || preventBack;

  const handleOpenAutoFocus = React.useCallback(
    (event: Event) => {
      onOpenAutoFocus?.(event);

      if (event.defaultPrevented) {
        return;
      }

      const content = event.currentTarget as HTMLElement | null;
      if (!content) {
        return;
      }

      event.preventDefault();

      if (!canAutoFocus()) {
        return;
      }

      const firstInput = getFirstFocusableInput(content);

      if (firstInput) {
        firstInput.focus({ preventScroll: true });
      }
    },
    [onOpenAutoFocus]
  );

  const handleBack = () => {
    activeConfig?.onBack?.();
    goPrevious?.();
  };

  const contentAnimation = reduceMotion
    ? isMobile
      ? {
          open: { opacity: 1, y: 0 },
          closed: { opacity: 1, y: 0 },
          transition: { duration: 0 }
        }
      : {
          open: { opacity: 1, scale: 1, x: '-50%', y: '-50%' },
          closed: { opacity: 1, scale: 1, x: '-50%', y: '-50%' },
          transition: { duration: 0 }
        }
    : isMobile
      ? {
          open: { opacity: 1, y: 0 },
          closed: { opacity: 0, y: '100%' },
          transition: { duration: 0.2, ease: 'easeOut' as const }
        }
      : {
          open: { opacity: 1, scale: 1, x: '-50%', y: '-50%' },
          closed: { opacity: 0, scale: 0.95, x: '-50%', y: '-50%' },
          transition: { duration: 0.15, ease: 'easeInOut' as const }
        };

  return (
    <StepsDialogPortal>
      {visualOpen && (
        <div
          key={dialogId}
          className="fixed inset-0 z-50 pointer-events-none"
          dir={direction}
        >
          <StepsDialogOverlay />
          <DialogPrimitive.Content
            forceMount
            asChild
            onOpenAutoFocus={handleOpenAutoFocus}
            onCloseAutoFocus={(e) => e.preventDefault()}
            aria-describedby={ariaDescribedBy}
          >
            <motion.div
              data-slot="steps-dialog-content"
              layout={false}
              className={cn(
                'bg-background fixed w-full border shadow-lg overflow-hidden p-0 outline-none pointer-events-auto flex flex-col',
                'inset-x-0 bottom-0 top-auto rounded-t-2xl max-h-[95dvh]',
                'md:inset-auto md:top-[50%] md:left-[50%] md:rounded-3xl md:max-h-[85dvh]',
                maxWidth,
                className
              )}
              aria-busy={isLoading}
              style={style}
              initial={contentAnimation.closed}
              animate={open ? contentAnimation.open : contentAnimation.closed}
              transition={contentAnimation.transition}
            >
              {effectiveConfig && !isMobile && (
                <div className="flex min-w-0 flex-row items-center gap-2 px-6 pt-0 pb-3 bg-background-base border-b border-border-subtle md:pt-4 md:bg-background-surface shrink-0 sticky top-0 z-10">
                  <button
                    type="button"
                    disabled={shouldShowIcon}
                    className={cn(
                      'relative rounded-xl bg-background-base p-2 border flex items-center justify-center overflow-hidden transition-colors size-10',
                      !shouldShowIcon &&
                        'cursor-pointer hover:bg-secondary-hover/50',
                      shouldShowIcon && 'cursor-default'
                    )}
                    onClick={handleBack}
                  >
                    <AnimatePresence mode="popLayout">
                      {shouldShowIcon && displayIcon && (
                        <motion.div
                          key={`icon-${displayIcon.displayName || displayIcon.name || 'default'}`}
                          className="absolute inset-0 flex items-center justify-center"
                          initial={{ scale: 0.7, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.7, opacity: 0 }}
                          transition={{ duration: 0.2, ease: 'easeInOut' }}
                        >
                          {React.createElement(displayIcon, {
                            size: 24,
                            weight: displayIconWeight
                          })}
                        </motion.div>
                      )}
                      {!shouldShowIcon && (
                        <motion.div
                          key="back"
                          className="absolute inset-0 flex items-center justify-center"
                          initial={{ scale: 0.7, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.7, opacity: 0 }}
                          transition={{ duration: 0.2, ease: 'easeInOut' }}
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
                  <DialogPrimitive.Title
                    data-slot="steps-dialog-title"
                    className="min-w-0 flex-1 truncate text-lg leading-normal font-medium text-start"
                  >
                    <TruncateText className="min-w-0 max-w-full">
                      {effectiveConfig.title}
                    </TruncateText>
                  </DialogPrimitive.Title>
                  {effectiveConfig.headerAction}
                  {showCloseButton && (
                    <DialogPrimitive.Close
                      data-slot="steps-dialog-close"
                      className="ring-offset-background focus:ring-ring data-[state=open]:bg-accent data-[state=open]:text-muted-foreground rounded-xs opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
                    >
                      <XIcon className="size-5" />
                      <span className="sr-only">Close</span>
                    </DialogPrimitive.Close>
                  )}
                </div>
              )}
              {effectiveConfig && isMobile && (
                <DialogPrimitive.Title
                  data-slot="steps-dialog-title"
                  className="sr-only"
                >
                  {effectiveConfig.title}
                </DialogPrimitive.Title>
              )}
              {!effectiveConfig && (
                <DialogPrimitive.Title
                  data-slot="steps-dialog-title"
                  className="sr-only"
                >
                  Dialog
                </DialogPrimitive.Title>
              )}
              {!effectiveConfig && showCloseButton && (
                <DialogPrimitive.Close
                  data-slot="steps-dialog-close"
                  className="ring-offset-background focus:ring-ring data-[state=open]:bg-accent data-[state=open]:text-muted-foreground absolute top-4 end-4 rounded-xs opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 z-10"
                >
                  <XIcon className="size-5" />
                  <span className="sr-only">Close</span>
                </DialogPrimitive.Close>
              )}
              <div
                data-slot="steps-dialog-body"
                className="flex-1 min-h-0 overflow-y-auto"
              >
                {children}
              </div>
              {effectiveConfig?.footer ? (
                <div className="sticky bottom-0 z-10 bg-background">
                  {effectiveConfig.footer}
                </div>
              ) : (
                effectiveConfig &&
                !hideFooter && (
                  <div className="flex flex-row gap-2 px-6 py-5 border-t border-border-subtle shrink-0 sticky bottom-0 z-10 bg-background">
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
                      disabled={nextDisabled || isLoading}
                      onClick={handleNext}
                    >
                      {nextLabel}
                    </Button>
                  </div>
                )
              )}
              <AnimatePresence>
                {isLoading && (
                  <motion.div
                    className={cn(
                      'absolute inset-0 z-20 flex items-center justify-center bg-background/60',
                      !reduceMotion && 'backdrop-blur-sm'
                    )}
                    role="status"
                    aria-live="polite"
                    layout={false}
                    initial={
                      (reduceMotion
                        ? REDUCED_LOADING_ANIMATION
                        : LOADING_ANIMATION
                      ).initial
                    }
                    animate={
                      (reduceMotion
                        ? REDUCED_LOADING_ANIMATION
                        : LOADING_ANIMATION
                      ).animate
                    }
                    exit={
                      (reduceMotion
                        ? REDUCED_LOADING_ANIMATION
                        : LOADING_ANIMATION
                      ).exit
                    }
                    transition={
                      (reduceMotion
                        ? REDUCED_LOADING_ANIMATION
                        : LOADING_ANIMATION
                      ).transition
                    }
                  >
                    <LoadingSpinner color="primary" size="sm" removePadding />
                    <span className="sr-only">Loading</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </DialogPrimitive.Content>
        </div>
      )}
    </StepsDialogPortal>
  );
}
