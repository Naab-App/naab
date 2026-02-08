import { ChartPolarIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { LoadingSpinner } from '@/components/common/loading-spinner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { usePopularTreatmentsSection } from '@/hooks/pages/_app/dashboard';

import { GaugeChart } from './gauge-chart';
import { TimeFilterPopover } from './time-filter-popover';
import { TreatmentList } from './treatment-list';

export function PopularTreatmentsSection() {
  const { t } = useTranslation();
  const popularTreatments = usePopularTreatmentsSection();

  return (
    <Card className="flex flex-col gap-y-1.5 md:gap-y-3 w-full">
      <CardHeader className="flex flex-row items-center justify-between gap-2 p-0 md:p-0">
        <CardTitle className="flex flex-col gap-y-0">
          <p className="text-text-primary text-sm md:text-base font-semibold">
            {t('dashboard.popularTreatments.title')}
          </p>
          <p className="text-text-tertiary text-[10px] md:text-sm font-normal hidden md:block">
            {t('dashboard.popularTreatments.subtitle')}
          </p>
        </CardTitle>
        <TimeFilterPopover
          period={popularTreatments.period}
          onPeriodChange={popularTreatments.handlePeriodChange}
        />
      </CardHeader>
      <CardContent className="flex flex-col gap-y-3 p-0 md:p-0 flex-1">
        {popularTreatments.isLoading ? (
          <div className="flex items-center justify-center h-full min-h-32">
            <LoadingSpinner size="sm" />
          </div>
        ) : popularTreatments.isEmpty ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ChartPolarIcon weight="duotone" className="size-4 md:size-5" />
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
          <>
            <GaugeChart
              segments={popularTreatments.gaugeSegments}
              totalLabel={t('dashboard.popularTreatments.totalLabel')}
              totalValue={popularTreatments.totalCount}
            />
            <TreatmentList treatments={popularTreatments.treatments} />
          </>
        )}
      </CardContent>
    </Card>
  );
}
