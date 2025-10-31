import { useTranslation } from 'react-i18next';

export function PageHeader() {
  const { t } = useTranslation();
  return (
    <div className="flex justify-center flex-col">
      <h1 className="text-3xl font-special text-center">
        {t('selectClinic.pageHeader.title')}
      </h1>
      <p className="text-text-tertiary/80 text-sm text-center">
        {t('selectClinic.pageHeader.subtitle')}
      </p>
    </div>
  );
}
