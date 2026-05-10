import { useTranslation } from 'react-i18next';

export function AuthLegalFooter() {
  const { t } = useTranslation();

  return (
    <p className="fixed inset-x-0 bottom-4 z-10 flex h-6 items-center justify-center px-4 text-center text-xs leading-6 text-text-tertiary sm:bottom-6">
      {t('authLegalFooter.prefix')}{' '}
      <a
        href="/privacy"
        className="font-medium text-text-primary opacity-80 transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none"
      >
        {t('authLegalFooter.policyLabel')}
      </a>
    </p>
  );
}
