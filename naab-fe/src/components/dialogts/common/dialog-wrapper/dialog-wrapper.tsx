import type { ComponentProps, FormEventHandler, ReactNode } from 'react';
import * as React from 'react';
import type { Icon } from '@phosphor-icons/react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';
import { Form as FormWrapperForm } from '@/components/common/form-wrapper';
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
} from '@/components/dialogts/dialog';
import { Button } from '@/components/ui/button';
import { DrawerDescription, DrawerTitle } from '@/components/ui/drawer';
import { cn } from '@/utils/common/cn';

const DialogWrapperFormIdContext = React.createContext<string | null>(null);

export function useDialogWrapperFormId(): string {
  const id = React.useContext(DialogWrapperFormIdContext);
  if (id === null) {
    throw new Error('useDialogWrapperFormId must be used within DialogWrapper');
  }

  return id;
}

interface DialogWrapperFormProps<T extends FieldValues> {
  form: UseFormReturn<T, unknown, unknown>;
  children: React.ReactNode;
  onSubmit?: FormEventHandler;
  className?: string;
  id?: string;
}

export function DialogWrapperForm<T extends FieldValues>(
  props: DialogWrapperFormProps<T>
) {
  const contextFormId = React.useContext(DialogWrapperFormIdContext);
  if (contextFormId === null) {
    throw new Error('DialogWrapperForm must be used within DialogWrapper');
  }
  const formElementId = props.id ?? contextFormId;

  return (
    <FormWrapperForm
      form={props.form}
      onSubmit={props.onSubmit}
      className={cn('flex flex-col gap-y-6', props.className)}
      id={formElementId}
    >
      {props.children}
    </FormWrapperForm>
  );
}

interface DialogWrapperProps {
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
  allowContentOverflow?: boolean;
  maxWidth?: string;
  headerClassName?: string;
  titleClassName?: string;
  contentClassName?: string;
  bodyClassName?: string;
  footerClassName?: string;
  showContentLoadingOverlay?: boolean;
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
  renderConfirmButton?: (ctx: {
    formId: string;
    disabled: boolean;
    isLoading: boolean;
  }) => ReactNode;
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
  cancelLabel?: ReactNode;
  confirmLabel?: ReactNode;
  isLoading?: boolean;
  onConfirm?: () => void;
  confirmDisabled?: boolean;
  confirmVariant?: 'primary' | 'secondary' | 'outline' | 'destructive';
  confirmType?: 'button' | 'submit';
  confirmFormId?: string;
  footerClassName?: string;
  renderConfirmButton?: (ctx: {
    formId: string;
    disabled: boolean;
    isLoading: boolean;
  }) => ReactNode;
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

function DialogWrapperDescription(props: {
  className?: string;
  children: ReactNode;
}) {
  const { isMobile } = usePrimitiveDialog();
  const className = cn(props.className);

  if (isMobile) {
    return (
      <DrawerDescription className={className}>
        {props.children}
      </DrawerDescription>
    );
  }

  return (
    <DialogDescription className={className}>
      {props.children}
    </DialogDescription>
  );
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
      <DialogWrapperDescription className="sr-only">
        <DialogWrapperTitleContent>{props.title}</DialogWrapperTitleContent>
      </DialogWrapperDescription>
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
  const formId = props.confirmFormId ?? '';

  const confirmControl = props.renderConfirmButton ? (
    props.renderConfirmButton({
      formId,
      disabled: isConfirmDisabled,
      isLoading: !!props.isLoading
    })
  ) : (
    <Button
      type={confirmType}
      variant={confirmVariant}
      size="lgTall"
      layout="grow"
      form={confirmType === 'submit' ? props.confirmFormId : undefined}
      onClick={confirmType === 'button' ? props.onConfirm : undefined}
      disabled={isConfirmDisabled}
      loading={props.isLoading}
    >
      {props.confirmLabel}
    </Button>
  );

  return (
    <DialogFooter className={props.footerClassName}>
      {props.cancelLabel != null && props.cancelLabel !== '' ? (
        <DialogCancelButton layout="grow" disabled={props.isLoading}>
          {props.cancelLabel}
        </DialogCancelButton>
      ) : null}
      {confirmControl}
    </DialogFooter>
  );
}

function DialogWrapperContent(
  props: DialogWrapperProps & { dialogFormId: string }
) {
  const maxWidth = props.maxWidth ?? 'md:max-w-[500px]';
  const showCloseButton = props.showCloseButton ?? true;
  const showHeader = props.showHeader ?? true;
  const confirmType = props.confirmType ?? 'button';
  const hasConfirmAction =
    props.renderConfirmButton !== undefined || props.confirmLabel !== undefined;
  const hasDefaultFooter =
    !props.hideFooter &&
    hasConfirmAction &&
    (confirmType === 'submit' ||
      props.onConfirm !== undefined ||
      props.renderConfirmButton !== undefined);

  const showContentOverlay = props.showContentLoadingOverlay === true;

  return (
    <DialogContent
      className={cn(
        maxWidth,
        'grid grid-rows-[auto_minmax(0,1fr)_auto] gap-0 p-0',
        props.contentClassName
      )}
      isLoading={!!(showContentOverlay && props.isLoading)}
      showCloseButton={showCloseButton}
      showDragHandle={props.showDragHandle}
      allowContentOverflow={props.allowContentOverflow}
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
      {!props.description && !showHeader && (
        <DialogWrapperDescription className="sr-only">
          {props.title}
        </DialogWrapperDescription>
      )}
      <DialogBody
        className={cn('flex flex-col gap-6 py-6', props.bodyClassName)}
      >
        {props.description && (
          <div className="grid gap-2 px-6 min-w-0 overflow-hidden">
            <div className="flex min-w-0">
              <DialogDescription asChild>
                <TruncateText
                  as="p"
                  className="text-base font-medium text-text-secondary w-fit max-w-fit"
                >
                  {props.description}
                </TruncateText>
              </DialogDescription>
            </div>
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
          confirmFormId={props.dialogFormId}
          footerClassName={props.footerClassName}
          renderConfirmButton={props.renderConfirmButton}
        />
      ) : null}
    </DialogContent>
  );
}

export function DialogWrapper(props: DialogWrapperProps) {
  const rawId = React.useId();
  const dialogFormId = `dms-dialog-form-${rawId.replace(/:/g, '')}`;

  const handleOpenChange = (open: boolean) => {
    props.onOpenChange(open);
  };

  const requestFormSubmit = React.useCallback(() => {
    const el = document.getElementById(dialogFormId);
    if (el instanceof HTMLFormElement) {
      el.requestSubmit();
    }
  }, [dialogFormId]);

  const confirmType = props.confirmType ?? 'button';
  const resolvedOnEnterSubmit =
    props.onEnterSubmit ??
    (confirmType === 'submit' ? requestFormSubmit : props.onConfirm);

  const canUseEnterSubmit =
    props.onConfirm !== undefined || confirmType === 'submit';

  const resolvedIsEnterDisabled =
    props.isEnterDisabled ??
    (canUseEnterSubmit
      ? () => !!(props.confirmDisabled || props.isLoading)
      : undefined);

  return (
    <DialogWrapperFormIdContext.Provider value={dialogFormId}>
      <Dialog
        open={props.open}
        onOpenChange={handleOpenChange}
        disableAnimations={props.disableAnimations}
        onEnterSubmit={resolvedOnEnterSubmit}
        isEnterDisabled={resolvedIsEnterDisabled}
      >
        <DialogWrapperContent {...props} dialogFormId={dialogFormId} />
      </Dialog>
    </DialogWrapperFormIdContext.Provider>
  );
}

export const useDialog = usePrimitiveDialog;
