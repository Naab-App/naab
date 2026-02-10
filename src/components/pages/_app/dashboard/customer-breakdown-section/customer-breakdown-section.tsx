import { lazy, Suspense } from 'react';

import { TrendUpIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { useInView } from 'react-intersection-observer';

import { LoadingSpinner } from '@/components/common/loading-spinner';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { useCustomerBreakdown } from '@/hooks/pages/_app/dashboard/customer-breakdown';

const CustomerBreakdownChart = lazy(() =>
  import('./radial-chart-content').then((m) => ({
    default: m.RadialChartContent
  }))
);

function ChartLoading() {
  return (
    <div className="mx-auto aspect-square w-full max-w-[260px] min-h-[220px] flex items-center justify-center">
      <LoadingSpinner size="md" />
    </div>
  );
}

export function CustomerBreakdownSection() {
  const { t } = useTranslation();
  const customerBreakdown = useCustomerBreakdown();
  const { ref, inView } = useInView({ triggerOnce: true, threshold: 0.1 });

  return (
    <Card className="p-5">
      <CardHeader className="gap-1 pb-0">
        <CardTitle className="flex flex-col gap-y-0.5">
          <p className="text-text-primary text-base font-semibold">
            {t('dashboard.customerBreakdown.title')}
          </p>
          <p className="text-text-tertiary text-sm">
            {t('dashboard.customerBreakdown.subtitle')}
          </p>
        </CardTitle>
      </CardHeader>
      <CardContent className="mt-4 flex flex-col gap-y-4 p-0">
        <div className="flex flex-wrap items-start justify-between gap-4">
          {customerBreakdown.items.map((item) => (
            <div key={item.key} className="flex min-w-[90px] flex-col gap-y-1">
              <p
                className="text-sm font-semibold"
                style={{ color: item.color }}
              >
                {item.formattedValue}
              </p>
              <div className="flex items-center gap-x-1 text-xs text-text-tertiary">
                <span
                  className="h-0.5 w-4 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span>{item.shortLabel}</span>
              </div>
            </div>
          ))}
        </div>
        <div ref={ref} className="flex w-full items-center justify-center">
          {inView ? (
            <Suspense fallback={<ChartLoading />}>
              <CustomerBreakdownChart
                chartData={customerBreakdown.chartData}
                chartConfig={customerBreakdown.chartConfig}
                totalFormatted={customerBreakdown.totalFormatted}
                totalLabel={t('dashboard.customerBreakdown.totalLabel')}
              />
            </Suspense>
          ) : (
            <ChartLoading />
          )}
        </div>
      </CardContent>
      <CardFooter className="flex flex-col items-start gap-1 text-[13px] text-text-tertiary">
        <div className="flex items-center gap-1 text-text-primary text-sm font-medium">
          <span>{t('dashboard.customerBreakdown.growth')}</span>
          <TrendUpIcon className="size-4 text-success" />
        </div>
        <p>{t('dashboard.customerBreakdown.footer')}</p>
      </CardFooter>
    </Card>
  );
}
