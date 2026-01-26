import { useEffect, useRef } from 'react';

import { ShieldCheckIcon, WarningIcon } from '@phosphor-icons/react';
import { REGEXP_ONLY_DIGITS } from 'input-otp';
import { useTranslation } from 'react-i18next';

import { CountDown, DialogWrapper, Form } from '@/components/common';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import {
  FormControl,
  FormField,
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
import { useTwoFactorDialog } from '@/hooks/pages/_app/settings';

/**
 * OTP Input wrapper that handles focus management when mounted inside a dialog.
 * This ensures the OTP input receives focus after the dialog's animations complete.
 */
function OtpInputField(props: {
  field: {
    value: string;
    name: string;
    onChange: (value: string) => void;
    onBlur: () => void;
  };
  fieldRef: (element: HTMLInputElement | null) => void;
  inputRef: React.MutableRefObject<HTMLInputElement | null>;
  otpLength: number;
  onComplete: () => void;
  isVerifying: boolean;
}) {
  const localRef = useRef<HTMLInputElement | null>(null);

  // Focus the input when this component mounts
  useEffect(() => {
    const focusInput = () => {
      const input = localRef.current;
      if (input) {
        input.focus();
      }
    };

    // Use multiple attempts to ensure focus is set after dialog animations
    const timeoutId = setTimeout(() => {
      requestAnimationFrame(() => {
        focusInput();
        // Fallback: try again after a short delay
        setTimeout(focusInput, 100);
      });
    }, 50);

    return () => clearTimeout(timeoutId);
  }, []);

  // Also handle clicks to refocus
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
        props.fieldRef(element);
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
      <InputOTPGroup className="flex gap-x-3 w-[75%]">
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

interface TwoFactorDialogProps {
  isOpen: boolean;
  onClose: () => void;
  email: string;
  isEnabled: boolean;
}

export function TwoFactorDialog(props: TwoFactorDialogProps) {
  const { t } = useTranslation();
  const twoFactorDialog = useTwoFactorDialog({
    isOpen: props.isOpen,
    onClose: props.onClose,
    email: props.email,
    isEnabled: props.isEnabled
  });
  const dialogKey = props.isEnabled ? 'disableDialog' : 'enableDialog';
  const isLoading =
    twoFactorDialog.isSendingCode || twoFactorDialog.isVerifying;
  const renderContent = () => {
    if (twoFactorDialog.step === 'password') {
      return (
        <Form
          key="password-form"
          form={twoFactorDialog.passwordForm}
          onSubmit={twoFactorDialog.onPasswordSubmit}
          className="flex flex-col"
        >
          <div className="px-6 py-4 flex flex-col gap-y-4">
            {props.isEnabled && (
              <Alert variant="warning">
                <WarningIcon className="size-4" />
                <AlertDescription>
                  {t('settings.twoFactor.disableDialog.warning')}
                </AlertDescription>
              </Alert>
            )}
            <FormField
              control={twoFactorDialog.passwordForm.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {t(`settings.twoFactor.${dialogKey}.passwordLabel`)}
                  </FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      ref={(element) => {
                        twoFactorDialog.passwordInputRef.current = element;
                        field.ref(element);
                      }}
                      type="password"
                      placeholder={t(
                        `settings.twoFactor.${dialogKey}.passwordPlaceholder`
                      )}
                      autoComplete="current-password"
                      autoFocus
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <DialogFooter className="px-6 py-5 border-t border-border-subtle">
            <Button
              type="button"
              variant="outline"
              className="min-w-18 flex-1 hidden md:flex"
              onClick={twoFactorDialog.handleClose}
              disabled={isLoading}
            >
              {t(`settings.twoFactor.${dialogKey}.cancelButton`)}
            </Button>
            <Button
              type="submit"
              variant={props.isEnabled ? 'destructive' : 'primary'}
              className="min-w-18 flex-1"
              disabled={isLoading}
              loading={isLoading}
              loadingProps={{ color: 'white' }}
            >
              {t(`settings.twoFactor.${dialogKey}.continueButton`)}
            </Button>
          </DialogFooter>
        </Form>
      );
    }
    return (
      <Form
        key="otp-form"
        form={twoFactorDialog.otpForm}
        onSubmit={twoFactorDialog.onOtpSubmit}
        className="flex flex-col"
      >
        <div className="px-6 py-4 flex flex-col gap-y-4">
          <p className="text-sm text-text-secondary text-center">
            {t(`settings.twoFactor.${dialogKey}.codeSent`, {
              email: props.email
            })}
          </p>
          <FormField
            control={twoFactorDialog.otpForm.control}
            name="code"
            render={({ field: { ref, ...field } }) => (
              <FormItem className="flex w-full flex-col items-center gap-y-3">
                <FormControl>
                  <OtpInputField
                    field={field}
                    fieldRef={ref}
                    inputRef={twoFactorDialog.inputRef}
                    otpLength={twoFactorDialog.otpLength}
                    onComplete={() => twoFactorDialog.onOtpSubmit()}
                    isVerifying={twoFactorDialog.isVerifying}
                  />
                </FormControl>
              </FormItem>
            )}
          />
          <div className="flex items-center justify-center text-sm text-text-tertiary">
            {twoFactorDialog.isResendCooldownActive &&
            twoFactorDialog.resendAvailableAt ? (
              <span className="flex items-center gap-x-1">
                {t('verifyOtp.pageFooter.resendIn')}
                <CountDown
                  targetDate={twoFactorDialog.resendAvailableAt}
                  className="w-[35px]"
                />
              </span>
            ) : (
              <Button
                type="button"
                variant="link"
                size="link"
                className="text-sm"
                onClick={twoFactorDialog.onResend}
                disabled={twoFactorDialog.isSendingCode}
                loading={twoFactorDialog.isSendingCode}
              >
                {t('verifyOtp.pageFooter.resendButton')}
              </Button>
            )}
          </div>
        </div>
        <DialogFooter className="px-6 py-5 border-t border-border-subtle">
          <Button
            type="button"
            variant="outline"
            className="min-w-18 flex-1 hidden md:flex"
            onClick={twoFactorDialog.handleClose}
            disabled={twoFactorDialog.isVerifying}
          >
            {t(`settings.twoFactor.${dialogKey}.cancelButton`)}
          </Button>
          <Button
            type="submit"
            variant={props.isEnabled ? 'destructive' : 'primary'}
            className="min-w-18 flex-1"
            disabled={
              !twoFactorDialog.isOtpComplete || twoFactorDialog.isVerifying
            }
            loading={twoFactorDialog.isVerifying}
            loadingProps={{ color: 'white' }}
          >
            {t(`settings.twoFactor.${dialogKey}.verifyButton`)}
          </Button>
        </DialogFooter>
      </Form>
    );
  };
  return (
    <DialogWrapper
      open={props.isOpen}
      onOpenChange={twoFactorDialog.handleClose}
      title={t(`settings.twoFactor.${dialogKey}.title`)}
      icon={ShieldCheckIcon}
      maxWidth="sm:max-w-md"
      hideFooter
    >
      {renderContent()}
    </DialogWrapper>
  );
}
