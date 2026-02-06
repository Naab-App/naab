import { useTranslation } from 'react-i18next';

import { CardHeader, CardTitle } from '@/components/ui/card';

export function StockSectionHeader() {
  const translation = useTranslation();

  return (
    <CardHeader className="p-0 md:p-0 ">
      <CardTitle className="flex flex-col gap-y-0">
        <div className="flex flex-col gap-y-0">
          <p className="text-text-primary text-sm md:text-base font-semibold">
            {translation.t('dashboard.stockAvailability.title')}
          </p>
          <p className="text-text-tertiary text-[10px] md:text-sm font-normal hidden md:block">
            {translation.t('dashboard.stockAvailability.subtitle')}
          </p>
        </div>
      </CardTitle>
    </CardHeader>
  );
}
