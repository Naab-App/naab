import { useTranslation } from 'react-i18next';
import { AuthVerificationFooter } from '@/components/pages/_auth/auth-verification-footer';
import type { VerifyOtpHook } from '@/hooks/pages/_auth/verify-otp';

interface PageFooterProps {
  verifyOtp: VerifyOtpHook;
}

export function PageFooter(props: PageFooterProps) {
  const { t } = useTranslation();
  const verifyOtp = props.verifyOtp;
  const buttonText = verifyOtp.isResetPasswordFlow
    ? t('verifyOtp.pageFooter.continueButton')
    : t('verifyOtp.pageFooter.verifyButton');

  return (
    <AuthVerificationFooter
      submitLabel={buttonText}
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
  );
}
