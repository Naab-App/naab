import { useTranslation } from 'react-i18next';

export function GreetingSection() {
  const { t } = useTranslation();

  return (
    <div>
      <p className="text-text-primary text-2xl font-semibold">
        {t('dashboard.greeting')}
      </p>
    </div>
  );
}
