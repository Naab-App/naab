import { useTranslation } from 'react-i18next';

export function AuthLegalFooter() {
  const { t } = useTranslation();

  return (
    <p className="fixed inset-x-0 bottom-4 z-10 px-4 text-center text-xs leading-5 text-text-tertiary sm:bottom-6">
      {t('authLegalFooter.prefix')}{' '}
      <a
        href="/privacy"
        className="font-medium text-text-primary underline-offset-2 transition-colors hover:underline focus-visible:underline focus-visible:outline-none"
      >
        {t('authLegalFooter.policyLabel')}
      </a>
    </p>
  );
}
