import { useTranslation } from 'react-i18next';

export function PricingFooter() {
  const { t } = useTranslation();
  return (
    <div className="mt-12 text-center">
      <p className="text-base text-text-secondary">
        {t('pricingDialog.enterprisePrompt')}{' '}
        <a
          href="#"
          className="text-text-primary font-medium hover:underline"
        >
          {t('pricingDialog.bookDemo')}
        </a>
      </p>
    </div>
  );
}
