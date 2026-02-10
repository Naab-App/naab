import type { ReactNode } from 'react';

import {
  ArrowLeftIcon,
  type Icon,
  type IconWeight
} from '@phosphor-icons/react';

import {
  StepsDialogFooter,
  StepsDialogHeader,
  StepsDialogNext,
  StepsDialogPrevious,
  StepsDialogStep,
  StepsDialogTitle,
  useStepsDialog
} from '@/components/common/steps-dialog';
import { Button } from '@/components/ui/button';

import { LoadingSpinner } from '../loading-spinner';

interface StepsDialogStepWrapperProps {
  title: string;
  icon: Icon;
  iconWeight?: IconWeight;
  isLoading?: boolean;
  children: ReactNode;
  footer?: ReactNode;
  headerAction?: ReactNode;
  showBackButton?: boolean;
  backLabel?: string;
  onBack?: () => void;
  nextLabel?: string;
  onNext?: () => void;
  nextDisabled?: boolean;
  nextAsStepNext?: boolean;
  backAsStepPrevious?: boolean;
  hideFooter?: boolean;
}

export function StepsDialogStepWrapper(props: StepsDialogStepWrapperProps) {
  const IconComponent = props.icon;
  const iconWeight = props.iconWeight ?? 'regular';
  const isLoading = props.isLoading ?? false;
  const showBackButton = props.showBackButton ?? true;
  const backLabel = props.backLabel ?? 'Back';
  const nextLabel = props.nextLabel ?? 'Next';
  const nextDisabled = props.nextDisabled ?? false;
  const nextAsStepNext = props.nextAsStepNext ?? false;
  const backAsStepPrevious = props.backAsStepPrevious ?? false;
  const hideFooter = props.hideFooter ?? false;

  const { activeStep } = useStepsDialog();
  const isFirstStep = activeStep === 0;

  return (
    <StepsDialogStep className="p-0" title={props.title} icon={props.icon}>
      <StepsDialogHeader className="flex flex-row items-center gap-2 px-6 pt-4 pb-3 bg-background-surface border-b border-border-subtle">
        {isFirstStep ? (
          <div className="rounded-xl bg-background-base p-2 border">
            <IconComponent size={24} weight={iconWeight} />
          </div>
        ) : (
          <StepsDialogPrevious
            className="rounded-xl bg-background-base p-2 border cursor-pointer hover:bg-secondary-hover/50 transition-colors"
            onClick={props.onBack}
          >
            <ArrowLeftIcon
              size={24}
              weight="regular"
              className="rtl:rotate-180"
            />
          </StepsDialogPrevious>
        )}
        <StepsDialogTitle className="flex-1">{props.title}</StepsDialogTitle>
        {props.headerAction}
      </StepsDialogHeader>
      <div className="relative">
        {props.children}
        {isLoading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/60 backdrop-blur-sm">
            <LoadingSpinner color="primary" size="sm" removePadding />
          </div>
        )}
      </div>
      {props.footer ? (
        props.footer
      ) : !hideFooter ? (
        <StepsDialogFooter className="px-6 py-5 border-t border-border-subtle flex-row justify-end">
          {showBackButton &&
            (backAsStepPrevious ? (
              <StepsDialogPrevious
                className="relative flex items-center justify-center gap-x-2 group rounded-lg outline-none focus-visible:ring-0.4 cursor-pointer transition-all border border-border-default duration-200 bg-background-base py-2 px-4 text-sm h-9 min-w-18 flex-1"
                disabled={isLoading}
                onClick={props.onBack}
              >
                {backLabel}
              </StepsDialogPrevious>
            ) : (
              <Button
                type="button"
                variant="outline"
                className="min-w-18 flex-1"
                disabled={isLoading}
                onClick={props.onBack}
              >
                {backLabel}
              </Button>
            ))}
          {nextAsStepNext ? (
            <StepsDialogNext
              className="relative flex items-center justify-center gap-x-2 group rounded-lg outline-none focus-visible:ring-0.4 cursor-pointer transition-all border border-primary duration-200 text-primary-foreground bg-primary focus-visible:bg-primary/70 py-2 px-4 text-sm h-9 min-w-18 flex-1"
              disabled={nextDisabled || isLoading}
              onClick={props.onNext}
            >
              {nextLabel}
            </StepsDialogNext>
          ) : (
            <Button
              type="button"
              variant="primary"
              className="min-w-18 flex-1"
              disabled={nextDisabled || isLoading}
              onClick={props.onNext}
            >
              {nextLabel}
            </Button>
          )}
        </StepsDialogFooter>
      ) : null}
    </StepsDialogStep>
  );
}
