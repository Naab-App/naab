import { useTranslation } from 'react-i18next';

export function PageHeader() {
  const { t } = useTranslation();
  return (
    <p className="font-special text-4xl tracking-tight text-center mb-2">
      {t('signIn.pageHeader.title')}
      <br />
      <span className="italic">{t('signIn.pageHeader.titleHighlight')}</span>
    </p>
  );
}
