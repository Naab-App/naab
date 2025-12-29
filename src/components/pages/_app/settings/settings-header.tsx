import { useTranslation } from 'react-i18next';

export function SettingsHeader() {
  const { t } = useTranslation();

  return (
    <div className="flex items-center px-6 py-4 border-b border-border-default">
      <div className="flex flex-col gap-y-0.5">
        <h1 className="text-xl font-semibold text-text-primary">
          {t('settings.title')}
        </h1>
        <p className="text-sm text-text-secondary">
          {t('settings.description')}
        </p>
      </div>
    </div>
  );
}
