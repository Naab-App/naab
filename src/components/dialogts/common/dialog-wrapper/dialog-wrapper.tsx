import type { ComponentProps, ReactNode } from 'react';
import type { Icon } from '@phosphor-icons/react';
import { TruncateText } from '@/components/common/truncate-text';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogCancelButton as DialogPrimitiveCancelButton,
  DialogFooter as DialogPrimitiveFooter,
  DialogTitle,
  useDialog as usePrimitiveDialog
} from '@/components/dialogts/ui/dialog';
import { Button } from '@/components/ui/button';
import { DrawerTitle } from '@/components/ui/drawer';
import { cn } from '@/utils/common/cn';

export interface DialogWrapperProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  icon?: Icon;
  iconWeight?: ComponentProps<Icon>['weight'];
  titleExtra?: ReactNode;
  subtitle?: ReactNode;
  isLoading?: boolean;
  showCloseButton?: boolean;
  showDragHandle?: boolean;
  showHeader?: boolean;
  disableAnimations?: boolean;
  maxWidth?: string;
  headerClassName?: string;
  titleClassName?: string;
  contentClassName?: string;
  bodyClassName?: string;
  footerClassName?: string;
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

interface DialogWrapperHeaderProps {
  title: ReactNode;
  icon?: Icon;
  iconWeight?: ComponentProps<Icon>['weight'];
  subtitle?: ReactNode;
  titleExtra?: ReactNode;
  className?: string;
  titleClassName?: string;
}

type DialogWrapperFooterProps = ComponentProps<'div'>;

interface DialogWrapperCancelButtonProps extends ComponentProps<'button'> {
  variant?: 'outline' | 'ghost';
  layout?: 'default' | 'dialogAction' | 'grow';
}

interface DialogWrapperActionsProps {
  cancelLabel: ReactNode;
  confirmLabel: ReactNode;
  isLoading?: boolean;
  onConfirm?: () => void;
  confirmDisabled?: boolean;
  confirmVariant?: 'primary' | 'secondary' | 'outline' | 'destructive';
  confirmType?: 'button' | 'submit';
  footerClassName?: string;
}

function DialogWrapperTitleContent(props: { children: ReactNode }) {
  return (
    <TruncateText className="w-full min-w-0">{props.children}</TruncateText>
  );
}

function DialogWrapperTitle(props: {
  className?: string;
  children: ReactNode;
}) {
  const { isMobile } = usePrimitiveDialog();
  const className = cn(
    'min-w-0 truncate text-lg leading-normal font-medium text-start',
    props.className
  );

  if (isMobile) {
    return <DrawerTitle className={className}>{props.children}</DrawerTitle>;
  }

  return <DialogTitle className={className}>{props.children}</DialogTitle>;
}

export function DialogWrapperHeader(props: DialogWrapperHeaderProps) {
  const IconComponent = props.icon;

  return (
    <DialogHeader
      className={cn(
        'flex flex-row items-center gap-2 border-b border-border-subtle bg-background-base px-6 pb-3 pe-14 pt-0 md:bg-background-surface md:pt-4',
        'min-w-0 shrink-0 text-start',
        props.className
      )}
    >
      {IconComponent && (
        <div className="rounded-xl bg-background-base p-2 border shrink-0">
          <IconComponent size={24} weight={props.iconWeight ?? 'duotone'} />
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <DialogWrapperTitle
          className={cn('min-w-0 overflow-hidden', props.titleClassName)}
        >
          <DialogWrapperTitleContent>{props.title}</DialogWrapperTitleContent>
        </DialogWrapperTitle>
        {props.subtitle && (
          <p className="min-w-0 text-start text-xs text-text-tertiary">
            <TruncateText className="min-w-0">{props.subtitle}</TruncateText>
          </p>
        )}
      </div>
      {props.titleExtra}
    </DialogHeader>
  );
}

export function DialogFooter(props: DialogWrapperFooterProps) {
  const { className, ...footerProps } = props;

  return (
    <DialogPrimitiveFooter
      className={cn('px-6 py-5', className)}
      {...footerProps}
    />
  );
}

export function DialogCancelButton(props: DialogWrapperCancelButtonProps) {
  return <DialogPrimitiveCancelButton {...props} />;
}

export function DialogWrapperActions(props: DialogWrapperActionsProps) {
  const confirmType = props.confirmType ?? 'button';
  const confirmVariant = props.confirmVariant ?? 'primary';
  const isConfirmDisabled = !!(props.confirmDisabled || props.isLoading);

  return (
    <DialogFooter className={props.footerClassName}>
      <DialogCancelButton layout="grow" disabled={props.isLoading}>
        {props.cancelLabel}
      </DialogCancelButton>
      <Button
        type={confirmType}
        variant={confirmVariant}
        layout="grow"
        onClick={confirmType === 'button' ? props.onConfirm : undefined}
        disabled={isConfirmDisabled}
      >
        {props.confirmLabel}
      </Button>
    </DialogFooter>
  );
}

function DialogWrapperContent(
  props: Omit<DialogWrapperProps, 'open' | 'onOpenChange'>
) {
  const maxWidth = props.maxWidth ?? 'md:max-w-[500px]';
  const showCloseButton = props.showCloseButton ?? true;
  const showHeader = props.showHeader ?? true;
  const hasDefaultFooter =
    !props.hideFooter && props.cancelLabel && props.confirmLabel;

  return (
    <DialogContent
      className={cn(
        `${maxWidth} grid grid-rows-[auto_minmax(0,1fr)_auto] gap-0 p-0`,
        props.contentClassName
      )}
      isLoading={props.isLoading}
      showCloseButton={showCloseButton}
      showDragHandle={props.showDragHandle}
    >
      {showHeader ? (
        <DialogWrapperHeader
          title={props.title}
          icon={props.icon}
          iconWeight={props.iconWeight}
          subtitle={props.subtitle}
          titleExtra={props.titleExtra}
          className={props.headerClassName}
          titleClassName={props.titleClassName}
        />
      ) : (
        <DialogWrapperTitle className="sr-only">
          {props.title}
        </DialogWrapperTitle>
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
      {props.footer !== undefined ? (
        <div className="shrink-0">{props.footer}</div>
      ) : props.footerHint ? (
        <div className="px-6 py-3 border-t border-border-subtle bg-background-surface shrink-0">
          <p className="text-xs text-text-tertiary text-center">
            {props.footerHint}
          </p>
        </div>
      ) : hasDefaultFooter ? (
        <DialogWrapperActions
          cancelLabel={props.cancelLabel}
          confirmLabel={props.confirmLabel}
          isLoading={props.isLoading}
          onConfirm={props.onConfirm}
          confirmDisabled={props.confirmDisabled}
          confirmVariant={props.confirmVariant}
          confirmType={props.confirmType}
          footerClassName={props.footerClassName}
        />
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
          ? () => !!(props.confirmDisabled || props.isLoading)
          : undefined)
      }
    >
      <DialogWrapperContent {...props} />
    </Dialog>
  );
}

export const useDialog = usePrimitiveDialog;
