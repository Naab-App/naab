import { BellIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { AIReservation } from './ai-reservation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function AIReservationsSection() {
  const { t } = useTranslation();

  return (
    <Card className="p-5 gap-y-4">
      <CardHeader>
        <CardTitle className="flex justify-between items-center">
          <div className="flex flex-col gap-y-0.5">
            <p className="text-text-primary text-base font-semibold">
              {t('dashboard.aiReservations.title')}
            </p>
            <p className="text-text-tertiary text-sm font-normal">
              {t('dashboard.aiReservations.subtitle')}
            </p>
          </div>
          <p className="flex gap-x-1 items-center text-warning bg-warning-bg px-2 py-1 rounded-lg text-sm font-medium">
            <span>
              <BellIcon className="size-4 text-warning" />
            </span>
            {t('dashboard.aiReservations.actionRequired')}
          </p>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-y-2 max-h-64 overflow-y-scroll hide-scrollbar">
        <AIReservation />
        <AIReservation />
        <AIReservation />
        <AIReservation />
      </CardContent>
    </Card>
  );
}
