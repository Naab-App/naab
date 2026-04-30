import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

export function FormFooter() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-y-8">
      <p className="text-center text-sm text-text-tertiary">
        <Link to="/sign-in" className="text-text-primary font-semibold">
          {t('forgotPassword.formFooter.backToSignIn')}
        </Link>
      </p>
    </div>
  );
}
