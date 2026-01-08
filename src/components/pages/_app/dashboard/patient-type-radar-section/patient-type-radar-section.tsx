import { lazy, Suspense } from 'react';

import { ChartBarIcon } from '@phosphor-icons/react';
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

const BarChartContent = lazy(() => import('./bar-chart-content'));

function ChartSkeleton() {
  return (
    <div className="h-full w-full flex flex-col gap-3 p-4">
      <Skeleton className="h-8 w-full rounded-md" />
      <Skeleton className="h-8 w-4/5 rounded-md" />
      <Skeleton className="h-8 w-3/4 rounded-md" />
      <Skeleton className="h-8 w-2/3 rounded-md" />
      <Skeleton className="h-8 w-1/2 rounded-md" />
    </div>
  );
}

export function PatientTypeRadarSection() {
  const { t } = useTranslation();
  const popularTreatments = usePopularTreatments();
  const { ref, inView } = useInView({ triggerOnce: true, threshold: 0.1 });

  return (
    <Card className="flex flex-col gap-y-4">
      <CardHeader className="items-center">
        <CardTitle className="flex flex-col gap-y-0.5">
          <p className="text-text-primary text-base font-semibold">
            {t('dashboard.popularTreatments.title')}
          </p>
          <p className="text-text-tertiary text-sm font-normal">
            {t('dashboard.popularTreatments.subtitle')}
          </p>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1">
        <div ref={ref} className="h-85 w-full">
          {popularTreatments.isEmpty ? (
            <Empty className="h-full border-none">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <ChartBarIcon weight="duotone" />
                </EmptyMedia>
                <EmptyTitle>
                  {t('dashboard.popularTreatments.emptyTitle')}
                </EmptyTitle>
                <EmptyDescription>
                  {t('dashboard.popularTreatments.emptyDescription')}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : inView ? (
            <Suspense fallback={<ChartSkeleton />}>
              <BarChartContent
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
