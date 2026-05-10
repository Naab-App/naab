import { type ReactNode, useContext } from 'react';
import {
  ArrowLeftIcon,
  type Icon,
  type IconWeight
} from '@phosphor-icons/react';
import { LimitedButton } from '@/components/common/limited-button';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { TruncateText } from '@/components/common/truncate-text';
import { DialogStackContent } from '@/components/dialogts/vendor/kibo-ui/dialog-stack/dialog-stack-content';
import { DialogStackContext } from '@/components/dialogts/vendor/kibo-ui/dialog-stack/dialog-stack-context';
import { DialogStackFooter } from '@/components/dialogts/vendor/kibo-ui/dialog-stack/dialog-stack-footer';
import { DialogStackHeader } from '@/components/dialogts/vendor/kibo-ui/dialog-stack/dialog-stack-header';
import { DialogStackNext } from '@/components/dialogts/vendor/kibo-ui/dialog-stack/dialog-stack-next';
import { DialogStackPrevious } from '@/components/dialogts/vendor/kibo-ui/dialog-stack/dialog-stack-previous';
import { DialogStackTitle } from '@/components/dialogts/vendor/kibo-ui/dialog-stack/dialog-stack-title';
import { Button } from '@/components/ui/button';
import { useDialogSubmit } from '@/hooks/common/dialog-submit';

interface DialogStackWrapperProps {
  title: string;
  icon: Icon;
  iconWeight?: IconWeight;
  index?: number;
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
  nextDisabledReason?: string | null;
  nextAsStackNext?: boolean;
  nextAsStackPrevious?: boolean;
  backAsStackPrevious?: boolean;
  hideFooter?: boolean;
  onHeaderBack?: () => void;
}

export function DialogStackWrapper(props: DialogStackWrapperProps) {
  const IconComponent = props.icon;
  const iconWeight = props.iconWeight ?? 'regular';
  const isLoading = props.isLoading ?? false;
  const showBackButton = props.showBackButton ?? true;
  const backLabel = props.backLabel ?? 'Back';
  const nextLabel = props.nextLabel ?? 'Next';
  const nextDisabled = props.nextDisabled ?? false;
  const nextAsStackNext = props.nextAsStackNext ?? false;
  const nextAsStackPrevious = props.nextAsStackPrevious ?? false;
  const backAsStackPrevious = props.backAsStackPrevious ?? false;
  const hideFooter = props.hideFooter ?? false;

  const isFirstDialog = props.index === undefined || props.index === 0;
  const context = useContext(DialogStackContext);
  const isActive = context.activeIndex === (props.index ?? 0);

  useDialogSubmit({
    open: context.isOpen && isActive,
    onSubmit: props.onNext,
    isDisabled: () => nextDisabled || isLoading
  });

  return (
    <DialogStackContent
      index={props.index}
      className="p-0 overflow-hidden gap-0"
    >
      <DialogStackHeader className="flex min-w-0 flex-row items-center gap-2 px-6 pt-0 pb-3 bg-background-base border-b border-border-subtle md:pt-4 md:bg-background-surface">
        {isFirstDialog ? (
          <div className="rounded-xl bg-background-base p-2 border shrink-0">
            <IconComponent size={24} weight={iconWeight} />
          </div>
        ) : (
          <DialogStackPrevious
            className="rounded-xl bg-background-base p-2 border shrink-0 cursor-pointer hover:bg-secondary-hover/50 transition-colors"
            onClick={props.onHeaderBack}
          >
            <ArrowLeftIcon
              size={24}
              weight="regular"
              className="rtl:rotate-180"
            />
          </DialogStackPrevious>
        )}
        <DialogStackTitle className="min-w-0 flex-1 overflow-hidden">
          <TruncateText className="min-w-0">{props.title}</TruncateText>
        </DialogStackTitle>
        {props.headerAction}
      </DialogStackHeader>
      <div className="relative overflow-hidden">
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
        <DialogStackFooter className="px-6 py-5 border-t border-border-default flex-row justify-end">
          {showBackButton &&
            (backAsStackPrevious ? (
              <DialogStackPrevious
                className="relative flex full-center gap-x-2 group rounded-lg outline-none focus-visible:ring-0.4 cursor-pointer transition-all border border-border-default duration-200 bg-background-base py-2 px-4 text-sm h-10 min-w-18 flex-1"
                disabled={isLoading}
                onClick={props.onBack}
              >
                {backLabel}
              </DialogStackPrevious>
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
          {nextAsStackPrevious ? (
            <DialogStackPrevious
              className="relative flex full-center gap-x-2 group rounded-lg outline-none focus-visible:ring-0.4 cursor-pointer transition-all border border-primary duration-200 text-primary-foreground bg-primary focus-visible:bg-primary/70 py-2 px-4 text-sm h-10 min-w-18 flex-1"
              disabled={nextDisabled || isLoading}
              onClick={props.onNext}
            >
              {nextLabel}
            </DialogStackPrevious>
          ) : nextAsStackNext ? (
            <DialogStackNext
              className="relative flex full-center gap-x-2 group rounded-lg outline-none focus-visible:ring-0.4 cursor-pointer transition-all border border-primary duration-200 text-primary-foreground bg-primary focus-visible:bg-primary/70 py-2 px-4 text-sm h-10 min-w-18 flex-1"
              disabled={nextDisabled || isLoading}
              onClick={props.onNext}
            >
              {nextLabel}
            </DialogStackNext>
          ) : (
            <LimitedButton
              type="button"
              variant="primary"
              size="lgTall"
              layout="dialogAction"
              disabled={nextDisabled || isLoading}
              disabledReason={props.nextDisabledReason}
              onClick={props.onNext}
            >
              {nextLabel}
            </LimitedButton>
          )}
        </DialogStackFooter>
      ) : null}
    </DialogStackContent>
  );
}
