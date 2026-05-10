import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

export function FormFooter() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-y-8">
      <p className="flex h-6 items-center justify-center text-center text-sm leading-6 text-text-tertiary">
        <Link
          to="/sign-in"
          className="text-text-primary font-medium opacity-80 transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none"
        >
          {t('forgotPassword.formFooter.backToSignIn')}
        </Link>
      </p>
    </div>
  );
}
