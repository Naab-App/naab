import { WhatsappLogoIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';

export function AIReservationsSection() {
  const { t } = useTranslation();

  return (
    <Card className="gap-y-1.5 md:gap-y-4 flex-1 w-full">
      <CardHeader className="p-0 md:p-0">
        <CardTitle className="flex justify-between items-center">
          <div className="flex flex-col gap-y-0">
            <p className="text-text-primary text-sm md:text-base font-semibold">
              {t('dashboard.aiReservations.title')}
            </p>
            <p className="text-text-tertiary text-[10px] md:text-sm font-normal hidden md:block">
              {t('dashboard.aiReservations.subtitle')}
            </p>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col flex-1 items-center justify-center py-2 md:py-0 p-0 md:p-0">
        <Empty className="border-none">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <WhatsappLogoIcon className="size-4 md:size-5" />
            </EmptyMedia>
            <EmptyTitle className="text-sm md:text-base">
              {t('dashboard.aiReservations.empty.title')}
            </EmptyTitle>
            <EmptyDescription className="text-xs md:text-sm">
              {t('dashboard.aiReservations.empty.description')}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </CardContent>
    </Card>
  );
}
