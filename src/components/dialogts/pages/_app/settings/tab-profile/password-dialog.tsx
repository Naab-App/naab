import { LockKeyIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { CountDown } from '@/components/common/count-down';
import { Form } from '@/components/common/form-wrapper';
import { OtpInputField } from '@/components/common/otp-input-field';
import { PasswordInput } from '@/components/common/password-input/password-input';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { DialogFooter } from '@/components/dialogts/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { usePasswordDialog } from '@/hooks/pages/_app/settings/password-dialog';
import type { ProfileHook } from '@/hooks/pages/_app/settings/profile';

interface PasswordDialogProps {
  profile: ProfileHook;
  skipInitialOtp?: boolean;
}

export function PasswordDialog(props: PasswordDialogProps) {
  const { t } = useTranslation();
  const { isMobile, isTablet } = useBreakpoint();
  const shouldAutoFocus = !isMobile && !isTablet;
  const { profile } = props;
  const passwordDialog = usePasswordDialog({
    isOpen: profile.isPasswordDialogOpen,
    onClose: profile.handleClosePasswordDialog,
    email: profile.profileData.email,
    hasPassword: profile.hasPassword,
    skipInitialOtp: props.skipInitialOtp
  });
  const dialogKey = profile.hasPassword ? 'changeDialog' : 'setDialog';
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
          onSubmit={passwordDialog.onPasswordSubmit}
          className="flex flex-col"
        >
          <div className="px-6 py-4 flex flex-col gap-y-4">
            <p className="text-sm text-text-secondary">
              {t('settings.password.passwordStepDescription')}
            </p>
            <FormField
              control={passwordDialog.passwordForm.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>
                    {t('settings.password.passwordLabel')}
                  </FormLabel>
                  <FormControl>
                    <PasswordInput
                      {...field}
                      ref={(element) => {
                        passwordDialog.passwordInputRef.current = element;
                        field.ref(element);
                      }}
                      placeholder={t('settings.password.passwordPlaceholder')}
                      autoComplete="new-password"
                      autoFocus={shouldAutoFocus}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={passwordDialog.passwordForm.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>
                    {t('settings.password.confirmPasswordLabel')}
                  </FormLabel>
                  <FormControl>
                    <PasswordInput
                      {...field}
                      placeholder={t(
                        'settings.password.confirmPasswordPlaceholder'
                      )}
                      autoComplete="new-password"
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
              onClick={passwordDialog.handleClose}
              disabled={isBusy}
            >
              {t('settings.password.cancelButton')}
            </Button>
            <Button
              type="submit"
              variant="primary"
              layout="dialogAction"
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
        onSubmit={passwordDialog.onOtpSubmit}
        className="flex flex-col"
      >
        <div className="px-6 py-4 flex flex-col gap-y-4">
          <p className="text-sm text-text-secondary text-center">
            {t(`settings.password.${dialogKey}.codeSent`, {
              email: profile.profileData.email
            })}
          </p>
          <FormField
            control={passwordDialog.otpForm.control}
            name="code"
            render={({ field: { ref, ...field } }) => (
              <FormItem className="flex w-full flex-col items-center gap-y-3 py-1 px-1">
                <FormControl>
                  <OtpInputField
                    field={field}
                    fieldRef={ref}
                    inputRef={passwordDialog.otpInputRef}
                    otpLength={passwordDialog.otpLength}
                    onComplete={() => passwordDialog.onOtpSubmit()}
                    isVerifying={passwordDialog.isVerifyingOtp}
                    shouldAutoFocus={shouldAutoFocus}
                    otpGroupWidth="sm"
                  />
                </FormControl>
              </FormItem>
            )}
          />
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
                size="linkSm"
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
            layout="dialogActionDesktop"
            onClick={passwordDialog.handleClose}
            disabled={isBusy}
          >
            {t('settings.password.cancelButton')}
          </Button>
          <Button
            type="submit"
            variant="primary"
            layout="dialogAction"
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
      open={profile.isPasswordDialogOpen}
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
