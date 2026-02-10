import { useEffect, useRef } from 'react';

import { CrownIcon, UserSwitchIcon } from '@phosphor-icons/react';
import { REGEXP_ONLY_DIGITS } from 'input-otp';
import { useTranslation } from 'react-i18next';

import {
  CountDown,
  DialogWrapper,
  Form,
  TruncateText
} from '@/components/common';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import {
  FormControl,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot
} from '@/components/ui/input-otp';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { useBreakpoint } from '@/hooks/common';
import { useTransferOwnershipDialog } from '@/hooks/pages/_app/settings/transfer-ownership-dialog';

function OtpInputField(props: {
  field: {
    value: string;
    name: string;
    onChange: (value: string) => void;
    onBlur: () => void;
  };
  inputRef: React.MutableRefObject<HTMLInputElement | null>;
  otpLength: number;
  onComplete: () => void;
  isVerifying: boolean;
  shouldAutoFocus: boolean;
}) {
  const localRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!props.shouldAutoFocus) {
      return;
    }
    const focusInput = () => {
      const input = localRef.current;
      if (input) {
        input.focus();
      }
    };

    const timeoutId = setTimeout(() => {
      requestAnimationFrame(() => {
        focusInput();
        setTimeout(focusInput, 100);
      });
    }, 50);

    return () => clearTimeout(timeoutId);
  }, [props.shouldAutoFocus]);

  useEffect(() => {
    const handleClick = () => {
      if (!props.isVerifying && localRef.current) {
        localRef.current.focus();
      }
    };
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [props.isVerifying]);

  return (
    <InputOTP
      ref={(element) => {
        localRef.current = element;
        props.inputRef.current = element;
      }}
      value={props.field.value ?? ''}
      onChange={props.field.onChange}
      onBlur={props.field.onBlur}
      name={props.field.name}
      onComplete={props.onComplete}
      maxLength={props.otpLength}
      autoComplete="one-time-code"
      inputMode="numeric"
      pattern={REGEXP_ONLY_DIGITS}
      containerClassName="flex w-full justify-center"
      className="text-text-primary"
    >
      <InputOTPGroup className="flex gap-x-3 w-[90%] justify-center!">
        {Array.from({ length: props.otpLength }).map((_, index) => (
          <InputOTPSlot
            key={index}
            index={index}
            className="flex h-12 w-12 items-center justify-center rounded-xl border border-border-default bg-background-surface text-xl font-semibold text-text-primary shadow-xs transition-all duration-150 data-[active=true]:border-border-dark data-[active=true]:bg-background-base data-[active=true]:shadow-[0_0_0_4px_rgba(10,10,10,0.05)]"
          />
        ))}
      </InputOTPGroup>
    </InputOTP>
  );
}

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
        <dialog.passwordForm.Field name="password">
          {(field) => (
            <FormItem errors={field.state.meta.errors}>
              <FormLabel required>
                {t('settings.clinic.transferOwnership.passwordLabel')}
              </FormLabel>
              <FormControl>
                <Input
                  ref={(element) => {
                    dialog.passwordInputRef.current = element;
                  }}
                  type="password"
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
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
        </dialog.passwordForm.Field>
      </div>
      <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
        <Button
          type="button"
          variant="outline"
          className="min-w-18 flex-1 hidden md:flex"
          onClick={() => dialog.setStep('select')}
          disabled={isLoading}
        >
          {t('settings.clinic.transferOwnership.backButton')}
        </Button>
        <Button
          type="submit"
          variant="primary"
          className="min-w-18 flex-1"
          disabled={isLoading}
          loading={isLoading}
        >
          {t('settings.clinic.transferOwnership.continueButton')}
        </Button>
      </DialogFooter>
    </Form>
  );

  const renderOtpStep = () => (
    <Form key="otp-form" form={dialog.otpForm} className="flex flex-col">
      <div className="px-6 flex flex-col gap-y-4">
        <p className="text-sm text-text-secondary text-center">
          {t('settings.clinic.transferOwnership.codeSent')}
        </p>
        <dialog.otpForm.Field name="code">
          {(field) => (
            <FormItem
              errors={field.state.meta.errors}
              className="flex w-full flex-col items-center gap-y-3 py-1 px-1"
            >
              <FormControl>
                <OtpInputField
                  field={{
                    value: field.state.value,
                    name: field.name,
                    onChange: field.handleChange,
                    onBlur: field.handleBlur
                  }}
                  inputRef={dialog.inputRef}
                  otpLength={dialog.otpLength}
                  onComplete={() => dialog.otpForm.handleSubmit()}
                  isVerifying={dialog.isVerifying}
                  shouldAutoFocus={shouldAutoFocus}
                />
              </FormControl>
            </FormItem>
          )}
        </dialog.otpForm.Field>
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
              size="link"
              className="text-sm"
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
          className="min-w-18 flex-1 hidden md:flex"
          onClick={dialog.handleClose}
          disabled={dialog.isVerifying}
        >
          {t('settings.clinic.transferOwnership.cancelButton')}
        </Button>
        <Button
          type="submit"
          variant="primary"
          className="min-w-18 flex-1"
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
                className="min-w-18 flex-1 hidden md:flex"
                onClick={dialog.handleClose}
              >
                {t('settings.clinic.transferOwnership.cancelButton')}
              </Button>
              <Button
                type="button"
                variant="primary"
                className="min-w-18 flex-1"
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
