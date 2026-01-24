import { lazy, Suspense } from 'react';

import { ChartPolarIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { useInView } from 'react-intersection-observer';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { usePopularTreatments } from '@/hooks/pages/_app/dashboard/patient-type-radar';

const RadarChartContent = lazy(() => import('./radar-chart-content'));

function ChartSkeleton() {
  return (
    <div className="flex h-full w-full items-center justify-center p-2 md:p-4">
      <Skeleton className="aspect-square h-full max-h-60 md:max-h-80 rounded-full" />
    </div>
  );
}

export function PatientTypeRadarSection() {
  const { t } = useTranslation();
  const popularTreatments = usePopularTreatments();
  const { ref, inView } = useInView({ triggerOnce: true, threshold: 0.1 });

  return (
    <Card className="flex flex-col gap-y-1.5 md:gap-y-4">
      <CardHeader className="items-start md:items-center p-0 md:p-0">
        <CardTitle className="flex flex-col gap-y-0 text-start md:text-center">
          <p className="text-text-primary text-sm md:text-base font-semibold">
            {t('dashboard.popularTreatments.title')}
          </p>
          <p className="text-text-tertiary text-[10px] md:text-sm font-normal hidden md:block">
            {t('dashboard.popularTreatments.subtitle')}
          </p>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 p-0 md:p-0">
        <div ref={ref} className="h-48 md:h-85 w-full">
          {popularTreatments.isEmpty ? (
            <Empty className="h-full border-none">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <ChartPolarIcon weight="duotone" className="size-4 md:size-5" />
                </EmptyMedia>
                <EmptyTitle className="text-sm md:text-base">
                  {t('dashboard.popularTreatments.emptyTitle')}
                </EmptyTitle>
                <EmptyDescription className="text-xs md:text-sm">
                  {t('dashboard.popularTreatments.emptyDescription')}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : inView ? (
            <Suspense fallback={<ChartSkeleton />}>
              <RadarChartContent
                data={popularTreatments.data}
                appointmentsLabel={t('dashboard.popularTreatments.appointments')}
              />
            </Suspense>
          ) : (
            <ChartSkeleton />
          )}
        </div>
      </CardContent>
    </Card>
  );
}
