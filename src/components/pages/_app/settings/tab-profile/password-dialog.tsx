import { useEffect, useRef } from 'react';

import { LockKeyIcon } from '@phosphor-icons/react';
import { REGEXP_ONLY_DIGITS } from 'input-otp';
import { useTranslation } from 'react-i18next';

import {
  CountDown,
  DialogWrapper,
  Form,
  PasswordInput
} from '@/components/common';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import {
  FormControl,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot
} from '@/components/ui/input-otp';
import { useBreakpoint } from '@/hooks/common';
import { usePasswordDialog } from '@/hooks/pages/_app/settings';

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
      <InputOTPGroup className="flex w-full max-w-sm gap-x-3 justify-center!">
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

interface PasswordDialogProps {
  isOpen: boolean;
  onClose: () => void;
  email: string;
  hasPassword: boolean;
  skipInitialOtp?: boolean;
}

export function PasswordDialog(props: PasswordDialogProps) {
  const { t } = useTranslation();
  const { isMobile, isTablet } = useBreakpoint();
  const shouldAutoFocus = !isMobile && !isTablet;
  const passwordDialog = usePasswordDialog({
    isOpen: props.isOpen,
    onClose: props.onClose,
    email: props.email,
    hasPassword: props.hasPassword,
    skipInitialOtp: props.skipInitialOtp
  });
  const dialogKey = props.hasPassword ? 'changeDialog' : 'setDialog';
  const isBusy =
    passwordDialog.isSendingCode ||
    passwordDialog.isVerifyingOtp ||
    passwordDialog.isSubmittingPassword;
  const renderContent = () => {
    if (passwordDialog.step === 'password') {
      return (
        <Form
          key="password-form"
          form={passwordDialog.passwordForm}
          className="flex flex-col"
        >
          <div className="px-6 py-4 flex flex-col gap-y-4">
            <p className="text-sm text-text-secondary">
              {t('settings.password.passwordStepDescription')}
            </p>
            <passwordDialog.passwordForm.Field name="password">
              {(field) => (
                <FormItem errors={field.state.meta.errors}>
                  <FormLabel required>
                    {t('settings.password.passwordLabel')}
                  </FormLabel>
                  <FormControl>
                    <PasswordInput
                      ref={(element) => {
                        passwordDialog.passwordInputRef.current = element;
                      }}
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                      onBlur={field.handleBlur}
                      placeholder={t('settings.password.passwordPlaceholder')}
                      autoComplete="new-password"
                      autoFocus={shouldAutoFocus}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            </passwordDialog.passwordForm.Field>
            <passwordDialog.passwordForm.Field name="confirmPassword">
              {(field) => (
                <FormItem errors={field.state.meta.errors}>
                  <FormLabel required>
                    {t('settings.password.confirmPasswordLabel')}
                  </FormLabel>
                  <FormControl>
                    <PasswordInput
                      value={field.state.value}
                      onChange={(e) => field.handleChange(e.target.value)}
                      onBlur={field.handleBlur}
                      placeholder={t(
                        'settings.password.confirmPasswordPlaceholder'
                      )}
                      autoComplete="new-password"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            </passwordDialog.passwordForm.Field>
          </div>
          <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
            <Button
              type="button"
              variant="outline"
              className="min-w-18 flex-1 hidden md:flex"
              onClick={passwordDialog.handleClose}
              disabled={isBusy}
            >
              {t('settings.password.cancelButton')}
            </Button>
            <Button
              type="submit"
              variant="primary"
              className="min-w-18 flex-1"
              disabled={isBusy}
              loading={passwordDialog.isSubmittingPassword}
            >
              {t(`settings.password.${dialogKey}.submitButton`)}
            </Button>
          </DialogFooter>
        </Form>
      );
    }
    return (
      <Form
        key="otp-form"
        form={passwordDialog.otpForm}
        className="flex flex-col"
      >
        <div className="px-6 py-4 flex flex-col gap-y-4">
          <p className="text-sm text-text-secondary text-center">
            {t(`settings.password.${dialogKey}.codeSent`, {
              email: props.email
            })}
          </p>
          <passwordDialog.otpForm.Field name="code">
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
                    inputRef={passwordDialog.otpInputRef}
                    otpLength={passwordDialog.otpLength}
                    onComplete={() => passwordDialog.otpForm.handleSubmit()}
                    isVerifying={passwordDialog.isVerifyingOtp}
                    shouldAutoFocus={shouldAutoFocus}
                  />
                </FormControl>
              </FormItem>
            )}
          </passwordDialog.otpForm.Field>
          <div className="flex items-center justify-center text-sm text-text-tertiary">
            {passwordDialog.isResendCooldownActive &&
            passwordDialog.resendAvailableAt ? (
              <span className="flex items-center gap-x-1">
                {t('verifyOtp.pageFooter.resendIn')}
                <CountDown
                  targetDate={passwordDialog.resendAvailableAt}
                  className="w-9"
                />
              </span>
            ) : (
              <Button
                type="button"
                variant="link"
                size="link"
                className="text-sm"
                onClick={passwordDialog.onResend}
                disabled={passwordDialog.isSendingCode}
                loading={passwordDialog.isSendingCode}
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
            onClick={passwordDialog.handleClose}
            disabled={isBusy}
          >
            {t('settings.password.cancelButton')}
          </Button>
          <Button
            type="submit"
            variant="primary"
            className="min-w-18 flex-1"
            disabled={!passwordDialog.isOtpComplete || isBusy}
            loading={passwordDialog.isVerifyingOtp}
          >
            {t(`settings.password.${dialogKey}.verifyButton`)}
          </Button>
        </DialogFooter>
      </Form>
    );
  };
  return (
    <DialogWrapper
      open={props.isOpen}
      onOpenChange={passwordDialog.handleClose}
      title={t(`settings.password.${dialogKey}.title`)}
      icon={LockKeyIcon}
      maxWidth="sm:max-w-md"
      hideFooter
    >
      {renderContent()}
    </DialogWrapper>
  );
}
