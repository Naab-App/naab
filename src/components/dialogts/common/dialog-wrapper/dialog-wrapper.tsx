import type { ComponentProps, ReactNode } from 'react';
import type { Icon } from '@phosphor-icons/react';
import { TruncateText } from '@/components/common/truncate-text';
import {
  Dialog,
  DialogBody,
  DialogCancelButton,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  useDialog
} from '@/components/dialogts/ui/dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/common/cn';

interface DialogWrapperProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  icon: Icon;
  iconWeight?: ComponentProps<Icon>['weight'];
  isLoading?: boolean;
  showCloseButton?: boolean;
  disableAnimations?: boolean;
  maxWidth?: string;
  contentClassName?: string;
  bodyClassName?: string;
  children?: ReactNode;
  footer?: ReactNode;
  footerHint?: ReactNode;
  cancelLabel?: string;
  confirmLabel?: string;
  onConfirm?: () => void;
  confirmDisabled?: boolean;
  confirmVariant?: 'primary' | 'secondary' | 'outline' | 'destructive';
  confirmType?: 'button' | 'submit';
  hideFooter?: boolean;
  onEnterSubmit?: () => void;
  isEnterDisabled?: () => boolean;
}

function DialogWrapperContent(
  props: Omit<DialogWrapperProps, 'open' | 'onOpenChange'>
) {
  const IconComponent = props.icon;
  const maxWidth = props.maxWidth ?? 'md:max-w-[500px]';
  const showCloseButton = props.showCloseButton ?? true;
  const confirmType = props.confirmType ?? 'button';
  const confirmVariant = props.confirmVariant ?? 'primary';
  const { isMobile } = useDialog();

  return (
    <DialogContent
      className={cn(`${maxWidth} p-0 overflow-hidden`, props.contentClassName)}
      isLoading={props.isLoading}
      showCloseButton={showCloseButton}
    >
      {!isMobile && (
        <DialogHeader className="flex flex-row items-center gap-2 px-6 pt-0 pb-3 bg-background-base border-b border-border-subtle md:pt-4 md:bg-background-surface min-w-0">
          <div className="rounded-xl bg-background-base p-2 border shrink-0">
            <IconComponent
              size={24}
              weight={props.iconWeight ?? 'duotone'}
            />
          </div>
          <DialogTitle className="flex-1 min-w-0 overflow-hidden">
            <TruncateText className="w-fit min-w-0">
              {props.title}
            </TruncateText>
          </DialogTitle>
        </DialogHeader>
      )}
      <DialogBody className={cn('flex flex-col gap-6', props.bodyClassName)}>
        {props.description && (
          <div className="grid gap-2 px-6 overflow-hidden">
            <DialogDescription className="text-base font-medium text-text-secondary break-words">
              {props.description}
            </DialogDescription>
          </div>
        )}
        {props.children}
      </DialogBody>
      {props.footer ? (
        props.footer
      ) : props.footerHint ? (
        <div className="px-6 py-3 border-t border-border-subtle bg-background-surface shrink-0">
          <p className="text-xs text-text-tertiary text-center">
            {props.footerHint}
          </p>
        </div>
      ) : !props.hideFooter && props.cancelLabel && props.confirmLabel ? (
        <DialogFooter>
          <DialogCancelButton layout="dialogAction" disabled={props.isLoading}>
            {props.cancelLabel}
          </DialogCancelButton>
          <Button
            type={confirmType}
            variant={confirmVariant}
            layout="dialogAction"
            onClick={confirmType === 'button' ? props.onConfirm : undefined}
            disabled={props.confirmDisabled ?? props.isLoading}
          >
            {props.confirmLabel}
          </Button>
        </DialogFooter>
      ) : null}
    </DialogContent>
  );
}

export function DialogWrapper(props: DialogWrapperProps) {
  const handleOpenChange = (open: boolean) => {
    props.onOpenChange(open);
  };

  return (
    <Dialog
      open={props.open}
      onOpenChange={handleOpenChange}
      disableAnimations={props.disableAnimations}
      onEnterSubmit={props.onEnterSubmit ?? props.onConfirm}
      isEnterDisabled={
        props.isEnterDisabled ??
        (props.onConfirm
          ? () => props.confirmDisabled ?? props.isLoading ?? false
          : undefined)
      }
    >
      <DialogWrapperContent {...props} />
    </Dialog>
  );
}
