import { useTranslation } from 'react-i18next';
import { AuthVerificationFooter } from '@/components/pages/_auth/auth-verification-footer';
import type { VerifyEmailHook } from '@/hooks/pages/_auth/verify-email';

interface PageFooterProps {
  verifyEmail: VerifyEmailHook;
}

export function PageFooter(props: PageFooterProps) {
  const { t } = useTranslation();
  const verifyEmail = props.verifyEmail;

  return (
    <AuthVerificationFooter
      submitLabel={t('verifyEmail.pageFooter.verifyButton')}
      resendLabel={t('verifyEmail.pageFooter.resendButton')}
      resendInLabel={t('verifyEmail.pageFooter.resendIn')}
      resendUnavailableLabel={t('verifyEmail.pageFooter.resendUnavailable')}
      isSubmitDisabled={!verifyEmail.isOtpComplete || verifyEmail.isVerifying}
      isSubmitting={verifyEmail.isVerifying}
      canResend={verifyEmail.hasEmail}
      isResendCooldownActive={verifyEmail.isResendCooldownActive}
      resendAvailableAt={verifyEmail.resendAvailableAt}
      isResending={verifyEmail.isResending}
      onResend={verifyEmail.onResend}
    />
  );
}
