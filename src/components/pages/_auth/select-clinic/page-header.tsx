import { useTranslation } from 'react-i18next';

export function PageHeader() {
  const { t } = useTranslation();

  return (
    <div className="text-center mb-2">
      <p className="text-4xl tracking-tight">
        {t('selectClinic.pageHeader.title')}
      </p>
      <p className="text-xl text-text-secondary mt-1">
        {t('selectClinic.pageHeader.subtitle')}
      </p>
    </div>
  );
}
