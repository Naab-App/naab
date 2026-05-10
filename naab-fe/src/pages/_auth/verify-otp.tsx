import type { VerifyOtpFormSchema } from '@/schemas/pages/_auth/verify-otp';
import { Trans, useTranslation } from 'react-i18next';
import { Form } from '@/components/common/form-wrapper';
import { OtpInputField } from '@/components/common/otp-input-field';
import { AuthPageHeader } from '@/components/pages/_auth/auth-page-header';
import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';
import { AuthVerificationFooter } from '@/components/pages/_auth/auth-verification-footer';
import { FormControl, FormField, FormItem } from '@/components/ui/form';
import { useVerifyOtp } from '@/hooks/pages/_auth/verify-otp';

export function VerifyOtpPage() {
  const { t } = useTranslation();
  const verifyOtp = useVerifyOtp();

  const flowType = verifyOtp.isResetPasswordFlow
    ? 'resetPassword'
    : 'emailVerification';
  const titleKey = `verifyOtp.pageHeader.${flowType}.title`;
  const subtitleKey = `verifyOtp.pageHeader.${flowType}.subtitle`;
  const subtitle = verifyOtp.email ? (
    <Trans
      i18nKey={subtitleKey}
      values={{ email: verifyOtp.email }}
      components={{
        email: <span dir="ltr" className="inline whitespace-nowrap" />
      }}
    />
  ) : (
    t('verifyOtp.pageHeader.subtitleFallback')
  );

  return (
    <AuthPageWrapper className="lg:w-[28rem]">
      <AuthPageHeader
        title={t(titleKey)}
        subtitle={subtitle}
        variant="stacked"
        subtitleClassName="text-base text-muted-foreground"
      />
      <Form<VerifyOtpFormSchema>
        form={verifyOtp.form}
        onSubmit={verifyOtp.onSubmit}
        className="flex flex-col gap-y-6"
      >
        <FormField
          control={verifyOtp.form.control}
          name="code"
          render={({ field: { ref, ...field } }) => (
            <FormItem className="w-full items-center px-1 py-1">
              <FormControl>
                <OtpInputField
                  field={field}
                  fieldRef={ref}
                  inputRef={verifyOtp.inputRef}
                  otpLength={verifyOtp.otpLength}
                  onComplete={verifyOtp.onSubmit}
                  isVerifying={verifyOtp.isVerifying}
                  size="xl"
                />
              </FormControl>
            </FormItem>
          )}
        />
        <AuthVerificationFooter
          resendPrompt={t('verifyOtp.pageFooter.resendPrompt')}
          resendLabel={t('verifyOtp.pageFooter.resendButton')}
          resendCooldownSecondsRemaining={
            verifyOtp.resendCooldownSecondsRemaining
          }
          resendUnavailableLabel={t('verifyOtp.pageFooter.resendUnavailable')}
          canResend={verifyOtp.canResend}
          isResendCooldownActive={verifyOtp.isResendCooldownActive}
          isResending={verifyOtp.isResending}
          onResend={verifyOtp.onResend}
        />
      </Form>
    </AuthPageWrapper>
  );
}
