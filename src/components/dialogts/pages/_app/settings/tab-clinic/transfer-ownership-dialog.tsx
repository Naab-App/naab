import { CrownIcon, UserSwitchIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { CountDown } from '@/components/common/count-down';
import { Form } from '@/components/common/form-wrapper';
import { OtpInputField } from '@/components/common/otp-input-field';
import { TruncateText } from '@/components/common/truncate-text';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { DialogFooter } from '@/components/dialogts/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useTransferOwnershipDialog } from '@/hooks/pages/_app/settings/transfer-ownership-dialog';

interface TransferOwnershipDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export function TransferOwnershipDialog(props: TransferOwnershipDialogProps) {
  const { t } = useTranslation();
  const { isMobile, isTablet } = useBreakpoint();
  const shouldAutoFocus = !isMobile && !isTablet;
  const dialog = useTransferOwnershipDialog({
    isOpen: props.isOpen,
    onClose: props.onClose
  });
  const isLoading = dialog.isSendingCode || dialog.isVerifying;

  const renderSelectOwnerStep = () => (
    <div className="px-6 flex flex-col gap-y-4">
      <p className="text-sm text-text-secondary">
        {t('settings.clinic.transferOwnership.selectOwnerDescription')}
      </p>
      {dialog.eligibleOwners.length === 0 ? (
        <div className="py-4 text-center text-text-tertiary text-sm">
          {t('settings.clinic.transferOwnership.noEligibleOwners')}
        </div>
      ) : (
        <Select
          value={dialog.selectedOwnerId ?? ''}
          onValueChange={dialog.setSelectedOwnerId}
        >
          <SelectTrigger className="w-full">
            <SelectValue
              placeholder={t(
                'settings.clinic.transferOwnership.selectPlaceholder'
              )}
            />
          </SelectTrigger>
          <SelectContent>
            {dialog.eligibleOwners.map((owner) => (
              <SelectItem key={owner.id} value={owner.userId}>
                <div className="flex items-center gap-x-2">
                  <Avatar className="size-6">
                    <AvatarImage src={owner.image ?? undefined} />
                    <AvatarFallback className="bg-primary/10 text-primary text-xs font-medium">
                      {owner.name?.charAt(0)?.toUpperCase() ?? '?'}
                    </AvatarFallback>
                  </Avatar>
                  <TruncateText>{owner.name}</TruncateText>
                  <span className="text-xs text-text-tertiary capitalize">
                    ({owner.role})
                  </span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </div>
  );

  const renderPasswordStep = () => (
    <Form
      key="password-form"
      form={dialog.passwordForm}
      onSubmit={dialog.onPasswordSubmit}
      className="flex flex-col"
    >
      <div className="px-6 flex flex-col gap-y-4">
        <div className="flex items-center gap-x-3 p-3 rounded-lg bg-background-surface border border-border-default">
          <Avatar className="size-9">
            <AvatarImage src={dialog.selectedOwner?.image ?? undefined} />
            <AvatarFallback className="bg-primary/10 text-primary font-medium">
              {dialog.selectedOwner?.name?.charAt(0)?.toUpperCase() ?? '?'}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col flex-1 min-w-0">
            <TruncateText className="text-sm font-medium text-text-primary">
              {dialog.selectedOwner?.name}
            </TruncateText>
            <TruncateText className="text-xs text-text-tertiary">
              {dialog.selectedOwner?.email}
            </TruncateText>
          </div>
          <CrownIcon className="size-5 text-amber-500" weight="duotone" />
        </div>
        <p className="text-sm text-text-secondary">
          {t('settings.clinic.transferOwnership.passwordDescription')}
        </p>
        <FormField
          control={dialog.passwordForm.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel required>
                {t('settings.clinic.transferOwnership.passwordLabel')}
              </FormLabel>
              <FormControl>
                <Input
                  {...field}
                  ref={(element) => {
                    dialog.passwordInputRef.current = element;
                    field.ref(element);
                  }}
                  type="password"
                  placeholder={t(
                    'settings.clinic.transferOwnership.passwordPlaceholder'
                  )}
                  autoComplete="current-password"
                  autoFocus={shouldAutoFocus}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
      <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
        <Button
          type="button"
          variant="outline"
          layout="dialogActionDesktop"
          onClick={() => dialog.setStep('select')}
          disabled={isLoading}
        >
          {t('settings.clinic.transferOwnership.backButton')}
        </Button>
        <Button
          type="submit"
          variant="primary"
          layout="dialogAction"
          disabled={isLoading}
          loading={isLoading}
        >
          {t('settings.clinic.transferOwnership.continueButton')}
        </Button>
      </DialogFooter>
    </Form>
  );

  const renderOtpStep = () => (
    <Form
      key="otp-form"
      form={dialog.otpForm}
      onSubmit={dialog.onOtpSubmit}
      className="flex flex-col"
    >
      <div className="px-6 flex flex-col gap-y-4">
        <p className="text-sm text-text-secondary text-center">
          {t('settings.clinic.transferOwnership.codeSent')}
        </p>
        <FormField
          control={dialog.otpForm.control}
          name="code"
          render={({ field: { ref, ...field } }) => (
            <FormItem className="flex w-full flex-col items-center gap-y-3 py-1 px-1">
              <FormControl>
                <OtpInputField
                  field={field}
                  fieldRef={ref}
                  inputRef={dialog.inputRef}
                  otpLength={dialog.otpLength}
                  onComplete={() => dialog.onOtpSubmit()}
                  isVerifying={dialog.isVerifying}
                  shouldAutoFocus={shouldAutoFocus}
                  otpGroupWidth="ninety"
                />
              </FormControl>
            </FormItem>
          )}
        />
        <div className="flex items-center justify-center text-sm text-text-tertiary">
          {dialog.isResendCooldownActive && dialog.resendAvailableAt ? (
            <span className="flex items-center gap-x-1">
              {t('verifyOtp.pageFooter.resendIn')}
              <CountDown
                targetDate={dialog.resendAvailableAt}
                className="w-[35px]"
              />
            </span>
          ) : (
            <Button
              type="button"
              variant="link"
              size="linkSm"
              onClick={dialog.onResend}
              disabled={dialog.isSendingCode}
              loading={dialog.isSendingCode}
            >
              {t('verifyOtp.pageFooter.resendButton')}
            </Button>
          )}
        </div>
      </div>
      <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
        <Button
          type="button"
          variant="outline"
          layout="dialogActionDesktop"
          onClick={dialog.handleClose}
          disabled={dialog.isVerifying}
        >
          {t('settings.clinic.transferOwnership.cancelButton')}
        </Button>
        <Button
          type="submit"
          variant="primary"
          layout="dialogAction"
          disabled={!dialog.isOtpComplete || dialog.isVerifying}
          loading={dialog.isVerifying}
        >
          {t('settings.clinic.transferOwnership.verifyButton')}
        </Button>
      </DialogFooter>
    </Form>
  );

  const renderContent = () => {
    switch (dialog.step) {
      case 'select':
        return (
          <>
            {renderSelectOwnerStep()}
            <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
              <Button
                type="button"
                variant="outline"
                layout="dialogActionDesktop"
                onClick={dialog.handleClose}
              >
                {t('settings.clinic.transferOwnership.cancelButton')}
              </Button>
              <Button
                type="button"
                variant="primary"
                layout="dialogAction"
                disabled={
                  !dialog.selectedOwnerId || dialog.eligibleOwners.length === 0
                }
                onClick={() => dialog.setStep('password')}
              >
                {t('settings.clinic.transferOwnership.continueButton')}
              </Button>
            </DialogFooter>
          </>
        );
      case 'password':
        return renderPasswordStep();
      case 'verify':
        return renderOtpStep();
      default:
        return null;
    }
  };

  return (
    <DialogWrapper
      open={props.isOpen}
      onOpenChange={dialog.handleClose}
      title={t('settings.clinic.transferOwnership.title')}
      icon={UserSwitchIcon}
      maxWidth="sm:max-w-md"
      hideFooter
    >
      {renderContent()}
    </DialogWrapper>
  );
}
