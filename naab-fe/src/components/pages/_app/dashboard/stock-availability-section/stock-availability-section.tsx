import { useTranslation } from 'react-i18next';
import { LowStockList } from '@/components/pages/_app/dashboard/stock-availability-section/low-stock-list';
import { StockProgressWithLegend } from '@/components/pages/_app/dashboard/stock-availability-section/stock-progress-with-legend';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { StockAvailabilitySectionHook } from '@/hooks/pages/_app/dashboard/stock-availability-section';

interface StockAvailabilitySectionProps {
  stockAvailabilitySection: StockAvailabilitySectionHook;
}

export function StockAvailabilitySection(props: StockAvailabilitySectionProps) {
  const { t } = useTranslation();
  const {
    containerRef,
    showQuantity,
    stockOverviewQuery,
    criticalItems,
    branches,
    isSingleBranchMode,
    segments,
    handleRestock
  } = props.stockAvailabilitySection;

  const isLoading = stockOverviewQuery.isLoading;

  return (
    <Card
      ref={containerRef}
      gap="dashboard"
      className="flex w-full min-h-0 flex-col overflow-hidden sm:flex-1 sm:max-h-97 xl:max-h-97"
    >
      <CardHeader className="p-0 md:p-0">
        <CardTitle className="flex flex-col gap-y-0">
          <p className="text-text-primary text-sm md:text-base font-semibold">
            {t('dashboard.stockAvailability.title')}
          </p>
          <p className="text-text-tertiary text-[10px] md:text-sm font-normal hidden md:block">
            {t('dashboard.stockAvailability.subtitle')}
          </p>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-y-5 p-0 md:p-0 flex-1 min-h-0 overflow-hidden">
        <div className="shrink-0">
          <StockProgressWithLegend segments={segments} isLoading={isLoading} />
        </div>
        {!isLoading && (
          <LowStockList
            items={criticalItems}
            onRestock={handleRestock}
            showQuantity={showQuantity}
            isSingleBranchMode={isSingleBranchMode}
            branches={branches}
          />
        )}
      </CardContent>
    </Card>
  );
}
