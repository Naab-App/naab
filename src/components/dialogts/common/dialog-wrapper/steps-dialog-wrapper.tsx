import type { ReactNode } from 'react';
import {
  ArrowLeftIcon,
  type Icon,
  type IconWeight
} from '@phosphor-icons/react';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { TruncateText } from '@/components/common/truncate-text';
import { useStepsDialog } from '@/components/dialogts/common/steps-dialog/context';
import { StepsDialogFooter } from '@/components/dialogts/common/steps-dialog/steps-dialog-footer';
import { StepsDialogHeader } from '@/components/dialogts/common/steps-dialog/steps-dialog-header';
import { StepsDialogNext } from '@/components/dialogts/common/steps-dialog/steps-dialog-next';
import { StepsDialogPrevious } from '@/components/dialogts/common/steps-dialog/steps-dialog-previous';
import { StepsDialogStep } from '@/components/dialogts/common/steps-dialog/steps-dialog-step';
import { StepsDialogTitle } from '@/components/dialogts/common/steps-dialog/steps-dialog-title';
import { Button } from '@/components/ui/button';
import { useBreakpoint } from '@/hooks/common/breakpoint';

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
  const { isMobile } = useBreakpoint();
  const isFirstStep = activeStep === 0;

  return (
    <StepsDialogStep className="p-0" title={props.title} icon={props.icon}>
      {!isMobile && (
        <StepsDialogHeader className="flex min-w-0 flex-row items-center gap-2 px-6 pb-3 bg-background-base border-b border-border-subtle md:pt-4 md:bg-background-surface">
          {isFirstStep ? (
            <div className="rounded-xl bg-background-base p-2 border shrink-0">
              <IconComponent size={24} weight={iconWeight} />
            </div>
          ) : (
            <StepsDialogPrevious
              className="rounded-xl bg-background-base p-2 border shrink-0 cursor-pointer hover:bg-secondary-hover/50 transition-colors"
              onClick={props.onBack}
            >
              <ArrowLeftIcon
                size={24}
                weight="regular"
                className="rtl:rotate-180"
              />
            </StepsDialogPrevious>
          )}
          <StepsDialogTitle className="min-w-0 flex-1 overflow-hidden">
            <TruncateText className="min-w-0">{props.title}</TruncateText>
          </StepsDialogTitle>
          {props.headerAction}
        </StepsDialogHeader>
      )}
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
        <StepsDialogFooter className="px-6 py-5 border-t border-border-default flex-row justify-end">
          {showBackButton &&
            (backAsStepPrevious ? (
              <StepsDialogPrevious
                className="relative flex items-center justify-center gap-x-2 group rounded-lg outline-none focus-visible:ring-0.4 cursor-pointer transition-all border border-border-default duration-200 bg-background-base py-2 px-4 text-sm h-10 min-w-18 flex-1"
                disabled={isLoading}
                onClick={props.onBack}
              >
                {backLabel}
              </StepsDialogPrevious>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="lgTall"
                layout="dialogAction"
                disabled={isLoading}
                onClick={props.onBack}
              >
                {backLabel}
              </Button>
            ))}
          {nextAsStepNext ? (
            <StepsDialogNext
              className="relative flex items-center justify-center gap-x-2 group rounded-lg outline-none focus-visible:ring-0.4 cursor-pointer transition-all border border-primary duration-200 text-primary-foreground bg-primary focus-visible:bg-primary/70 py-2 px-4 text-sm h-10 min-w-18 flex-1"
              disabled={nextDisabled || isLoading}
              onClick={props.onNext}
            >
              {nextLabel}
            </StepsDialogNext>
          ) : (
            <Button
              type="button"
              variant="primary"
              size="lgTall"
              layout="dialogAction"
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
