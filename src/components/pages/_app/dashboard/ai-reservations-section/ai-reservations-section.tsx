import { WhatsappLogoIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';

export function AIReservationsSection() {
  const { t } = useTranslation();

  return (
    <Card className="p-5 gap-y-4 flex-1">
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
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col flex-1 items-center justify-center">
        <Empty className="border-none">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <WhatsappLogoIcon className="size-5" />
            </EmptyMedia>
            <EmptyTitle>{t('dashboard.aiReservations.empty.title')}</EmptyTitle>
            <EmptyDescription>{t('dashboard.aiReservations.empty.description')}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </CardContent>
    </Card>
  );
}
