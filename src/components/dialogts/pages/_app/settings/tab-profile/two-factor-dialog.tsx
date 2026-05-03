import { ShieldCheckIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Form } from '@/components/common/form-wrapper';
import { OtpInputField } from '@/components/common/otp-input-field';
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
import { Input } from '@/components/ui/input';
import { useOtpResendCooldownSeconds } from '@/hooks/common/otp-resend-cooldown-seconds';
import type { ProfileHook } from '@/hooks/pages/_app/settings/profile';

interface TwoFactorDialogProps {
  profile: ProfileHook;
}

function TwoFactorDialogContent(props: TwoFactorDialogProps) {
  const { t } = useTranslation();
  const { profile } = props;
  const twoFactorDialog = profile.twoFactorDialog;
  const dialogKey = profile.profileData.twoFactorEnabled
    ? 'disableDialog'
    : 'enableDialog';
  const formId = useDialogWrapperFormId();
  const resendCooldownSecondsRemaining = useOtpResendCooldownSeconds(
    twoFactorDialog.resendAvailableAt
  );

  if (twoFactorDialog.step === 'password') {
    return (
      <Form
        key="password-form"
        id={formId}
        form={twoFactorDialog.passwordForm}
        onSubmit={twoFactorDialog.onPasswordSubmit}
        className="flex flex-col gap-y-6"
      >
        <div className="grid gap-5 px-6">
          <FormField
            control={twoFactorDialog.passwordForm.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel required>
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

  return (
    <Form
      key="otp-form"
      id={formId}
      form={twoFactorDialog.otpForm}
      onSubmit={twoFactorDialog.onOtpSubmit}
      className="flex flex-col gap-y-6"
    >
      <div className="grid gap-5 px-6">
        <p className="text-sm text-text-secondary text-center">
          {t(`settings.twoFactor.${dialogKey}.codeSent`, {
            email: profile.profileData.email
          })}
        </p>
        <FormField
          control={twoFactorDialog.otpForm.control}
          name="code"
          render={({ field: { ref, ...field } }) => (
            <FormItem className="w-full items-center py-1 px-1">
              <FormControl>
                <OtpInputField
                  field={field}
                  fieldRef={ref}
                  inputRef={twoFactorDialog.inputRef}
                  otpLength={twoFactorDialog.otpLength}
                  onComplete={() => twoFactorDialog.onOtpSubmit()}
                  isVerifying={twoFactorDialog.isVerifying}
                  otpGroupWidth="ninety"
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
            size="linkSm"
            className="inline-flex h-6 min-h-6 max-h-6 w-fit items-center justify-start rounded-lg p-0 text-start text-sm leading-6 font-medium text-text-primary opacity-80 transition-opacity hover:opacity-100 focus-visible:opacity-100 hover:no-underline focus-visible:no-underline focus-visible:outline-none"
            onClick={twoFactorDialog.onResend}
            disabled={
              twoFactorDialog.isSendingCode ||
              twoFactorDialog.isResendCooldownActive
            }
            loading={twoFactorDialog.isSendingCode}
          >
            <span className="inline-flex h-6 min-w-0 items-center gap-x-1 leading-6">
              {t('verifyOtp.pageFooter.resendButton')}
              {twoFactorDialog.isResendCooldownActive &&
                twoFactorDialog.resendAvailableAt && (
                  <span className="inline-flex items-center gap-x-0.5">
                    {`(${Math.max(1, resendCooldownSecondsRemaining)})`}
                  </span>
                )}
            </span>
          </Button>
        </p>
      </div>
    </Form>
  );
}

function TwoFactorDialogFooter(props: TwoFactorDialogProps) {
  const { t } = useTranslation();
  const { profile } = props;
  const twoFactorDialog = profile.twoFactorDialog;
  const dialogKey = profile.profileData.twoFactorEnabled
    ? 'disableDialog'
    : 'enableDialog';
  const formId = useDialogWrapperFormId();
  const isLoading =
    twoFactorDialog.isSendingCode || twoFactorDialog.isVerifying;
  const submitVariant = profile.profileData.twoFactorEnabled
    ? 'destructive'
    : 'primary';

  if (twoFactorDialog.step === 'password') {
    return (
      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          size="lgTall"
          layout="dialogActionDesktop"
          onClick={twoFactorDialog.handleClose}
          disabled={isLoading}
        >
          {t(`settings.twoFactor.${dialogKey}.cancelButton`)}
        </Button>
        <Button
          type="submit"
          variant={submitVariant}
          size="lgTall"
          layout="dialogAction"
          form={formId}
          disabled={isLoading}
          loading={isLoading}
          loadingProps={{ color: 'white' }}
        >
          {t(`settings.twoFactor.${dialogKey}.continueButton`)}
        </Button>
      </DialogFooter>
    );
  }

  return (
    <DialogFooter>
      <Button
        type="button"
        variant="outline"
        size="lgTall"
        layout="dialogActionDesktop"
        onClick={twoFactorDialog.handleClose}
        disabled={twoFactorDialog.isVerifying}
      >
        {t(`settings.twoFactor.${dialogKey}.cancelButton`)}
      </Button>
      <Button
        type="submit"
        variant={submitVariant}
        size="lgTall"
        layout="dialogAction"
        form={formId}
        disabled={!twoFactorDialog.isOtpComplete || twoFactorDialog.isVerifying}
        loading={twoFactorDialog.isVerifying}
        loadingProps={{ color: 'white' }}
      >
        {t(`settings.twoFactor.${dialogKey}.verifyButton`)}
      </Button>
    </DialogFooter>
  );
}

export function TwoFactorDialog(props: TwoFactorDialogProps) {
  const { t } = useTranslation();
  const { profile } = props;
  const twoFactorDialog = profile.twoFactorDialog;
  const dialogKey = profile.profileData.twoFactorEnabled
    ? 'disableDialog'
    : 'enableDialog';

  return (
    <DialogWrapper
      open={twoFactorDialog.isOpen}
      onOpenChange={twoFactorDialog.handleClose}
      title={t(`settings.twoFactor.${dialogKey}.title`)}
      icon={ShieldCheckIcon}
      maxWidth="md:max-w-md"
      footer={<TwoFactorDialogFooter profile={profile} />}
    >
      <TwoFactorDialogContent profile={profile} />
    </DialogWrapper>
  );
}
