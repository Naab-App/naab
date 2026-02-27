import { RestockDialog } from '@/components/dialogts/pages/_app/stock/restock-dialog/restock-dialog';
import { LowStockList } from '@/components/pages/_app/dashboard/stock-availability-section/low-stock-list';
import { StockProgressWithLegend } from '@/components/pages/_app/dashboard/stock-availability-section/stock-progress-with-legend';
import { StockSectionHeader } from '@/components/pages/_app/dashboard/stock-availability-section/stock-section-header';
import { Card, CardContent } from '@/components/ui/card';
import type { StockAvailabilitySectionHook } from '@/hooks/pages/_app/dashboard/stock-availability-section';

interface StockAvailabilitySectionProps {
  stockAvailabilitySection: StockAvailabilitySectionHook;
}

export function StockAvailabilitySection(props: StockAvailabilitySectionProps) {
  const {
    restockDialog,
    containerRef,
    showQuantity,
    stockOverviewQuery,
    criticalItems,
    branches,
    segments,
    handleRestock
  } = props.stockAvailabilitySection;

  const isLoading = stockOverviewQuery.isLoading;

  return (
    <Card
      ref={containerRef}
      gap="dashboard"
      className="flex-1 w-full min-h-0 max-h-97 overflow-hidden flex flex-col"
    >
      <StockSectionHeader />
      <CardContent className="flex flex-col gap-y-5 p-0 md:p-0 flex-1 min-h-0 overflow-hidden">
        <div className="shrink-0">
          <StockProgressWithLegend segments={segments} isLoading={isLoading} />
        </div>
        {!isLoading && (
          <LowStockList
            items={criticalItems}
            onRestock={handleRestock}
            showQuantity={showQuantity}
            branches={branches}
          />
        )}
      </CardContent>
      <RestockDialog restockDialog={restockDialog} branches={branches} />
    </Card>
  );
}
