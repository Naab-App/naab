import { useTranslation } from 'react-i18next';

export function PageHeader() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center gap-y-2">
      <h1 className="text-3xl font-special text-center text-text-primary">
        {t('enterPin.pageHeader.title')}
      </h1>
      <p className="text-text-secondary text-sm text-center">
        {t('enterPin.pageHeader.subtitle')}
      </p>
    </div>
  );
}
