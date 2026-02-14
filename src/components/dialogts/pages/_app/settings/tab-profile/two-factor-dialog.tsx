import { ShieldCheckIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { CountDown } from '@/components/common/count-down';
import { Form } from '@/components/common/form-wrapper';
import { OtpInputField } from '@/components/common/otp-input-field';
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
import { Input } from '@/components/ui/input';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import type { ProfileHook } from '@/hooks/pages/_app/settings/profile';
import { useTwoFactorDialog } from '@/hooks/pages/_app/settings/two-factor-dialog';

interface TwoFactorDialogProps {
  profile: ProfileHook;
}

export function TwoFactorDialog(props: TwoFactorDialogProps) {
  const { t } = useTranslation();
  const { isMobile, isTablet } = useBreakpoint();
  const shouldAutoFocus = !isMobile && !isTablet;
  const { profile } = props;
  const twoFactorDialog = useTwoFactorDialog({
    isOpen: profile.isTwoFactorDialogOpen,
    onClose: profile.handleCloseTwoFactorDialog,
    email: profile.profileData.email,
    isEnabled: profile.profileData.twoFactorEnabled
  });
  const dialogKey = profile.profileData.twoFactorEnabled
    ? 'disableDialog'
    : 'enableDialog';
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
              onClick={twoFactorDialog.handleClose}
              disabled={isLoading}
            >
              {t(`settings.twoFactor.${dialogKey}.cancelButton`)}
            </Button>
            <Button
              type="submit"
              variant={
                profile.profileData.twoFactorEnabled ? 'destructive' : 'primary'
              }
              layout="dialogAction"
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
              email: profile.profileData.email
            })}
          </p>
          <FormField
            control={twoFactorDialog.otpForm.control}
            name="code"
            render={({ field: { ref, ...field } }) => (
              <FormItem className="flex w-full flex-col items-center gap-y-3 py-1 px-1">
                <FormControl>
                  <OtpInputField
                    field={field}
                    fieldRef={ref}
                    inputRef={twoFactorDialog.inputRef}
                    otpLength={twoFactorDialog.otpLength}
                    onComplete={() => twoFactorDialog.onOtpSubmit()}
                    isVerifying={twoFactorDialog.isVerifying}
                    shouldAutoFocus={shouldAutoFocus}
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
        <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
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
            variant={
              profile.profileData.twoFactorEnabled ? 'destructive' : 'primary'
            }
            layout="dialogAction"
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
      open={profile.isTwoFactorDialogOpen}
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
