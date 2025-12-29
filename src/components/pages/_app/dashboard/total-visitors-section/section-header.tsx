import { useTranslation } from 'react-i18next';

import { CardHeader, CardTitle } from '@/components/ui/card';

export function SectionHeader() {
  const { t } = useTranslation();

  return (
    <CardHeader className="flex items-start justify-between flex-wrap gap-y-3">
      <CardTitle className="flex flex-col gap-y-0.5">
        <p className="text-text-primary text-base font-semibold">
          {t('dashboard.totalVisitors.title')}
        </p>
        <p className="text-text-tertiary text-sm font-normal">
          {t('dashboard.totalVisitors.subtitle')}
        </p>
      </CardTitle>
    </CardHeader>
  );
}
