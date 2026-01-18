import { useTranslation } from 'react-i18next';

interface PageHeaderProps {
  email?: string | null;
  isResetPasswordFlow: boolean;
}

export function PageHeader(props: PageHeaderProps) {
  const { t } = useTranslation();
  const titleKey = props.isResetPasswordFlow
    ? 'verifyOtp.pageHeader.resetPassword.title'
    : 'verifyOtp.pageHeader.emailVerification.title';
  const subtitleKey = props.isResetPasswordFlow
    ? 'verifyOtp.pageHeader.resetPassword.subtitle'
    : 'verifyOtp.pageHeader.emailVerification.subtitle';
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
