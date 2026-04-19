import { useTranslation } from 'react-i18next';
import { AuthLinkFooter } from '@/components/pages/_auth/auth-link-footer';

export function FormFooter() {
  const { t } = useTranslation();

  return (
    <AuthLinkFooter
      to="/sign-in"
      linkLabel={t('forgotPassword.formFooter.backToSignIn')}
    />
  );
}
