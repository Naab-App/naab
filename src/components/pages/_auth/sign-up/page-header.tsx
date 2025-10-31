import { useTranslation } from 'react-i18next';

export function PageHeader() {
  const { t } = useTranslation();
  return (
    <p className="font-special text-4xl tracking-tight text-center mb-2">
      {t('signUp.pageHeader.title')}
      <br />
      <span className="italic">{t('signUp.pageHeader.titleHighlight')}</span>
    </p>
  );
}
