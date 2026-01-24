import { useTranslation } from 'react-i18next';

interface PageHeaderProps {
  email?: string | null;
  isResetPasswordFlow: boolean;
  isTwoFactorFlow?: boolean;
}

export function PageHeader(props: PageHeaderProps) {
  const { t } = useTranslation();
  const flowType = props.isTwoFactorFlow
    ? 'twoFactor'
    : props.isResetPasswordFlow
      ? 'resetPassword'
      : 'emailVerification';
  const titleKey = `verifyOtp.pageHeader.${flowType}.title`;
  const subtitleKey = `verifyOtp.pageHeader.${flowType}.subtitle`;
  const subtitle = props.email
    ? t(subtitleKey, { email: props.email })
    : t('verifyOtp.pageHeader.subtitleFallback');
  return (
    <p className="text-4xl tracking-tight text-center mb-2">
      {t(titleKey)}
      <br />
      <span className="text-xl">{subtitle}</span>
    </p>
  );
}
