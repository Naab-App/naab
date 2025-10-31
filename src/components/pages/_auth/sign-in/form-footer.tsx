import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

export function FormFooter() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-y-8 pt-6">
      <p className="text-center text-sm text-text-tertiary">
        {t('signIn.formFooter.accountPrompt')}&nbsp;
        <Link to="/sign-up" className="text-text-primary font-semibold">
          {t('signIn.formFooter.actionLink')}
        </Link>
        &nbsp;{t('signIn.formFooter.actionSuffix')}
      </p>
      <p className="text-center text-xs text-text-tertiary/60">
        {t('signIn.formFooter.terms')}
      </p>
    </div>
  );
}
