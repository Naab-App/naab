import { useTranslation } from 'react-i18next';

export function PageHeader() {
  const { t } = useTranslation();

  return (
    <p className="text-4xl tracking-tight text-center mb-2">
      {t('enterPin.pageHeader.title')}
      <br />
      <span className="text-xl">{t('enterPin.pageHeader.subtitle')}</span>
    </p>
  );
}
