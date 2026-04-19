import { useTranslation } from 'react-i18next';
import { AuthLinkFooter } from '@/components/pages/_auth/auth-link-footer';

export function FormFooter() {
  const { t } = useTranslation();

  return (
    <AuthLinkFooter
      to="/sign-up"
      prompt={t('signIn.formFooter.accountPrompt')}
      linkLabel={t('signIn.formFooter.actionLink')}
      suffix={t('signIn.formFooter.actionSuffix')}
    />
  );
}
