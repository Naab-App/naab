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

  return (
    <Card
      ref={props.stockAvailabilitySection.containerRef}
      gap="dashboard"
      className="flex-1 w-full min-h-0 max-h-97 overflow-hidden flex flex-col"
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
          <StockProgressWithLegend
            segments={props.stockAvailabilitySection.segments}
            isLoading={props.stockAvailabilitySection.isLoading}
          />
        </div>
        {!props.stockAvailabilitySection.isLoading && (
          <LowStockList
            items={props.stockAvailabilitySection.criticalItems}
            onRestock={props.stockAvailabilitySection.handleRestock}
            showQuantity={props.stockAvailabilitySection.showQuantity}
            isSingleBranchMode={
              props.stockAvailabilitySection.isSingleBranchMode
            }
            branches={props.stockAvailabilitySection.branches}
          />
        )}
      </CardContent>
    </Card>
  );
}
