import { useTranslation } from 'react-i18next';
import type { VerifyOtpHook } from '@/hooks/pages/_auth/verify-otp';

interface PageHeaderProps {
  verifyOtp: VerifyOtpHook;
}

export function PageHeader(props: PageHeaderProps) {
  const { t } = useTranslation();
  const flowType = props.verifyOtp.isTwoFactorFlow
    ? 'twoFactor'
    : props.verifyOtp.isResetPasswordFlow
      ? 'resetPassword'
      : 'emailVerification';
  const titleKey = `verifyOtp.pageHeader.${flowType}.title`;
  const subtitleKey = `verifyOtp.pageHeader.${flowType}.subtitle`;
  const subtitle = props.verifyOtp.email
    ? t(subtitleKey, { email: props.verifyOtp.email })
    : t('verifyOtp.pageHeader.subtitleFallback');

  return (
    <p className="text-4xl tracking-tight text-center mb-2">
      {t(titleKey)}
      <br />
      <span className="text-xl">{subtitle}</span>
    </p>
  );
}
