import { ArrowLeftIcon, LockKeyIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { CountDown } from '@/components/common/count-down';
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

interface PasswordDialogProps {
  profile: ProfileHook;
}

function PasswordDialogContent(props: PasswordDialogProps) {
  const { t } = useTranslation();
  const { profile } = props;
  const passwordDialog = profile.passwordDialog;
  const dialogKey = profile.hasPassword ? 'changeDialog' : 'setDialog';
  const formId = useDialogWrapperFormId();

  if (passwordDialog.step === 'verify') {
    return (
      <Form
        key="otp-form"
        id={formId}
        form={passwordDialog.otpForm}
        onSubmit={passwordDialog.onOtpSubmit}
        className="flex flex-col gap-y-6"
      >
        <div className="grid gap-5 px-6">
          <p className="text-sm text-text-secondary text-center">
            {t(`settings.password.${dialogKey}.codeSent`, {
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
                  />
                </FormControl>
                <FormMessage className="text-center" />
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
                size="sm"
                onClick={passwordDialog.onResend}
                disabled={passwordDialog.isSendingCode}
                loading={passwordDialog.isSendingCode}
              >
                {t('verifyOtp.pageFooter.resendButton')}
              </Button>
            )}
          </div>
        </div>
      </Form>
    );
  }

  return (
    <Form
      key="password-form"
      id={formId}
      form={passwordDialog.passwordForm}
      onSubmit={passwordDialog.onPasswordSubmit}
      className="flex flex-col gap-y-6"
    >
      <div className="grid gap-5 px-6">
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
  const dialogKey = profile.hasPassword ? 'changeDialog' : 'setDialog';
  const formId = useDialogWrapperFormId();
  const isBusy =
    passwordDialog.isSendingCode || passwordDialog.isSubmittingPassword;

  if (passwordDialog.step === 'verify') {
    return (
      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          layout="dialogActionDesktop"
          onClick={passwordDialog.goBackToPassword}
          disabled={isBusy}
        >
          <ArrowLeftIcon className="size-4 rtl:rotate-180" />
          {t('settings.password.backButton')}
        </Button>
        <Button
          type="submit"
          variant="primary"
          layout="grow"
          form={formId}
          disabled={!passwordDialog.isOtpComplete || isBusy}
          loading={passwordDialog.isSubmittingPassword}
        >
          {t(`settings.password.${dialogKey}.submitButton`)}
        </Button>
      </DialogFooter>
    );
  }

  return (
    <DialogFooter>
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
        layout="grow"
        form={formId}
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
