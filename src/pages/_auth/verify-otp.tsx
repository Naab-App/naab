import type { VerifyOtpFormSchema } from '@/schemas/pages/_auth/verify-otp';
import { useTranslation } from 'react-i18next';
import { Form } from '@/components/common/form-wrapper';
import { AuthOtpInput } from '@/components/pages/_auth/auth-otp-input';
import { AuthPageHeader } from '@/components/pages/_auth/auth-page-header';
import { AuthPageWrapper } from '@/components/pages/_auth/auth-page-wrapper';
import { AuthVerificationFooter } from '@/components/pages/_auth/auth-verification-footer';
import { useVerifyOtp } from '@/hooks/pages/_auth/verify-otp';

export function VerifyOtpPage() {
  const { t } = useTranslation();
  const verifyOtp = useVerifyOtp();
  if (verifyOtp.isUnsupportedFlowRedirecting) {
    return null;
  }

  const flowType = verifyOtp.isTwoFactorFlow
    ? 'twoFactor'
    : verifyOtp.isResetPasswordFlow
      ? 'resetPassword'
      : 'emailVerification';
  const titleKey = `verifyOtp.pageHeader.${flowType}.title`;
  const subtitleKey = `verifyOtp.pageHeader.${flowType}.subtitle`;
  const subtitle = verifyOtp.email
    ? t(subtitleKey, { email: verifyOtp.email })
    : t('verifyOtp.pageHeader.subtitleFallback');
  const submitLabel = verifyOtp.isResetPasswordFlow
    ? t('verifyOtp.pageFooter.continueButton')
    : t('verifyOtp.pageFooter.verifyButton');

  return (
    <AuthPageWrapper>
      <AuthPageHeader
        title={t(titleKey)}
        subtitle={subtitle}
        variant="stacked"
      />
      <Form<VerifyOtpFormSchema>
        form={verifyOtp.form}
        onSubmit={verifyOtp.onSubmit}
        className="flex flex-col gap-y-6"
      >
        <AuthOtpInput
          form={verifyOtp.form}
          inputRef={verifyOtp.inputRef}
          otpLength={verifyOtp.otpLength}
          onComplete={verifyOtp.onSubmit}
          isSubmitting={verifyOtp.isVerifying}
        />
        <AuthVerificationFooter
          submitLabel={submitLabel}
          resendLabel={t('verifyOtp.pageFooter.resendButton')}
          resendInLabel={t('verifyOtp.pageFooter.resendIn')}
          resendUnavailableLabel={t('verifyOtp.pageFooter.resendUnavailable')}
          isSubmitDisabled={!verifyOtp.isOtpComplete || verifyOtp.isVerifying}
          isSubmitting={verifyOtp.isVerifying}
          canResend={verifyOtp.canResend}
          isResendCooldownActive={verifyOtp.isResendCooldownActive}
          resendAvailableAt={verifyOtp.resendAvailableAt}
          isResending={verifyOtp.isResending}
          onResend={verifyOtp.onResend}
        />
      </Form>
    </AuthPageWrapper>
  );
}
