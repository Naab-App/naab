import { ShieldCheckIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { CountDown } from '@/components/common/count-down';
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
              size="linkSm"
              onClick={twoFactorDialog.onResend}
              disabled={twoFactorDialog.isSendingCode}
              loading={twoFactorDialog.isSendingCode}
            >
              {t('verifyOtp.pageFooter.resendButton')}
            </Button>
          )}
        </div>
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
          layout="dialogActionDesktop"
          onClick={twoFactorDialog.handleClose}
          disabled={isLoading}
        >
          {t(`settings.twoFactor.${dialogKey}.cancelButton`)}
        </Button>
        <Button
          type="submit"
          variant={submitVariant}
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
        layout="dialogActionDesktop"
        onClick={twoFactorDialog.handleClose}
        disabled={twoFactorDialog.isVerifying}
      >
        {t(`settings.twoFactor.${dialogKey}.cancelButton`)}
      </Button>
      <Button
        type="submit"
        variant={submitVariant}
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
