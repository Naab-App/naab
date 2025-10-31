import { useTranslation } from 'react-i18next';

export function PageHeader() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col items-center gap-y-3 text-center">
      <div className="flex flex-col gap-y-2">
        <h1 className="text-3xl font-special leading-tight text-text-primary">
          {t('createClinic.pageHeader.title')}
        </h1>
        <p className="text-sm text-text-tertiary">
          {t('createClinic.pageHeader.subtitle')}
        </p>
      </div>
    </div>
  );
}
