import { ChartPolarIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { usePopularTreatments } from '@/hooks/pages/_app/dashboard/patient-type-radar';
import RadarChartContent from './radar-chart-content';

export function PatientTypeRadarSection() {
  const { t } = useTranslation();
  const popularTreatments = usePopularTreatments();

  return (
    <Card className="hidden xl:flex flex-col gap-y-1.5 md:gap-y-4 flex-1">
      <CardHeader className="items-start p-0 md:p-0">
        <CardTitle className="flex flex-col gap-y-0 text-start">
          <p className="text-text-primary text-sm md:text-base font-semibold">
            {t('dashboard.popularTreatments.title')}
          </p>
          <p className="text-text-tertiary text-[10px] md:text-sm font-normal hidden md:block">
            {t('dashboard.popularTreatments.subtitle')}
          </p>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 p-0 md:p-0">
        <div className="h-48 md:h-85 w-full">
          {popularTreatments.isEmpty ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <ChartPolarIcon
                    weight="duotone"
                    className="size-4 md:size-5"
                  />
                </EmptyMedia>
                <EmptyTitle>
                  {t('dashboard.popularTreatments.emptyTitle')}
                </EmptyTitle>
                <EmptyDescription>
                  {t('dashboard.popularTreatments.emptyDescription')}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <RadarChartContent
              data={popularTreatments.data}
              appointmentsLabel={t('dashboard.popularTreatments.appointments')}
            />
          )}
        </div>
      </CardContent>
    </Card>
  );
}
