import { LockKeyIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Form } from '@/components/common/form-wrapper';
import { OtpInputField } from '@/components/common/otp-input-field';
import { PasswordInput } from '@/components/common/password-input/password-input';
import {
  DialogFooter,
  DialogWrapper,
  useDialogWrapperFormId
} from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import type { ProfileHook } from '@/hooks/pages/_app/settings/profile';
import { cn } from '@/utils/common/cn';

interface PasswordDialogProps {
  profile: ProfileHook;
}

function PasswordDialogContent(props: PasswordDialogProps) {
  const { t } = useTranslation();
  const { profile } = props;
  const passwordDialog = profile.passwordDialog;
  const dialogKey = profile.hasPassword ? 'changeDialog' : 'setDialog';
  const dialogWrapperFormId = useDialogWrapperFormId();

  if (passwordDialog.step === 'verify') {
    return (
      <Form
        key="otp-form"
        id={dialogWrapperFormId}
        form={passwordDialog.otpForm}
        onSubmit={passwordDialog.onOtpSubmit}
        className="flex flex-col gap-y-6"
      >
        <div className="grid gap-5 px-6">
          <p
            className={cn(
              'min-h-5 text-center text-sm leading-5',
              passwordDialog.otpErrorMessage
                ? 'text-error'
                : 'text-text-secondary'
            )}
          >
            {passwordDialog.otpErrorMessage ??
              t(`settings.password.${dialogKey}.codeSent`, {
                email: profile.profileData.email
              })}
          </p>
          <FormField
            control={passwordDialog.otpForm.control}
            name="code"
            render={({ field: { ref, ...field } }) => (
              <FormItem className="w-full items-center py-1 px-1">
                <FormControl>
                  <OtpInputField
                    field={field}
                    fieldRef={ref}
                    inputRef={passwordDialog.otpInputRef}
                    otpLength={passwordDialog.otpLength}
                    onComplete={() => passwordDialog.onOtpSubmit()}
                    isVerifying={passwordDialog.isSubmittingPassword}
                    otpGroupWidth="sm"
                    data-invalid={!!passwordDialog.otpErrorMessage}
                  />
                </FormControl>
              </FormItem>
            )}
          />
          <p className="flex h-6 items-center justify-center gap-x-1 text-center text-sm leading-6 text-text-tertiary">
            <span className="inline-flex h-6 items-center leading-6">
              {t('verifyOtp.pageFooter.resendPrompt')}
            </span>
            <Button
              type="button"
              variant="link"
              size="sm"
              className="inline-flex h-6 min-h-6 max-h-6 w-fit items-center justify-start rounded-lg p-0 text-start text-sm leading-6 font-medium text-text-primary opacity-80 transition-opacity hover:opacity-100 focus-visible:opacity-100 hover:no-underline focus-visible:no-underline focus-visible:outline-none"
              onClick={passwordDialog.onResend}
              disabled={
                passwordDialog.isSendingCode ||
                passwordDialog.isResendCooldownActive
              }
              loading={passwordDialog.isSendingCode}
            >
              <span className="inline-flex h-6 min-w-0 items-center gap-x-1 leading-6">
                {t('verifyOtp.pageFooter.resendButton')}
                {passwordDialog.isResendCooldownActive &&
                  passwordDialog.resendAvailableAt && (
                    <span className="inline-flex items-center gap-x-0.5">
                      {`(${Math.max(
                        1,
                        passwordDialog.resendCooldownSecondsRemaining
                      )})`}
                    </span>
                  )}
              </span>
            </Button>
          </p>
        </div>
      </Form>
    );
  }

  return (
    <Form
      key="password-form"
      id={dialogWrapperFormId}
      form={passwordDialog.passwordForm}
      onSubmit={passwordDialog.onPasswordSubmit}
      className="flex flex-col gap-y-6"
    >
      <div className="grid gap-5 px-6">
        {profile.hasPassword && (
          <FormField
            control={passwordDialog.passwordForm.control}
            name="currentPassword"
            render={({ field }) => (
              <FormItem>
                <FormLabel required>
                  {t('settings.password.currentPasswordLabel')}
                </FormLabel>
                <FormControl>
                  <PasswordInput
                    {...field}
                    placeholder={t(
                      'settings.password.currentPasswordPlaceholder'
                    )}
                    autoComplete="current-password"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}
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
    </Form>
  );
}

function PasswordDialogFooter(props: PasswordDialogProps) {
  const { t } = useTranslation();
  const { profile } = props;
  const passwordDialog = profile.passwordDialog;
  const dialogWrapperFormId = useDialogWrapperFormId();
  const isBusy =
    passwordDialog.isSendingCode || passwordDialog.isSubmittingPassword;

  if (passwordDialog.step === 'verify') {
    return null;
  }

  return (
    <DialogFooter>
      <Button
        type="button"
        variant="outline"
        size="lgTall"
        layout="dialogActionDesktop"
        onClick={passwordDialog.handleClose}
        disabled={isBusy}
      >
        {t('settings.password.cancelButton')}
      </Button>
      <Button
        type="submit"
        variant="primary"
        size="lgTall"
        layout="grow"
        form={dialogWrapperFormId}
        disabled={isBusy}
        loading={passwordDialog.isSendingCode}
      >
        {t('settings.password.nextButton')}
      </Button>
    </DialogFooter>
  );
}

export function PasswordDialog(props: PasswordDialogProps) {
  const { t } = useTranslation();
  const { profile } = props;
  const passwordDialog = profile.passwordDialog;
  const dialogKey = profile.hasPassword ? 'changeDialog' : 'setDialog';

  return (
    <DialogWrapper
      open={passwordDialog.isOpen}
      onOpenChange={passwordDialog.handleClose}
      title={t(`settings.password.${dialogKey}.title`)}
      icon={LockKeyIcon}
      maxWidth="md:max-w-md"
      footer={<PasswordDialogFooter profile={profile} />}
    >
      <PasswordDialogContent profile={profile} />
    </DialogWrapper>
  );
}
