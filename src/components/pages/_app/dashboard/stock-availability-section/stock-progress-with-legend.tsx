import type { Segment } from '@/@types/pages/_app/dashboard/stock-availability-section/stock-progress-with-legend';
import { LegendItem } from '@/components/pages/_app/dashboard/stock-availability-section/legend-item';
import { SegmentedProgress } from '@/components/ui/segmented-progress';
import { Skeleton } from '@/components/ui/skeleton';
import { STOCK_COLORS } from '@/constants/pages/_app/dashboard';
import { useBreakpoint } from '@/hooks/common/breakpoint';

interface StockProgressWithLegendProps {
  segments: Segment[];
  isLoading?: boolean;
}

export function StockProgressWithLegend(props: StockProgressWithLegendProps) {
  const { isBelow } = useBreakpoint();
  const isMobile = isBelow('lg');

  const availableSegment = props.segments.find(
    (s) => s.color === STOCK_COLORS.available
  );
  const lowStockSegment = props.segments.find(
    (s) => s.color === STOCK_COLORS.lowStock
  );
  const outOfStockSegment = props.segments.find(
    (s) => s.color === STOCK_COLORS.outOfStock
  );

  return (
    <div className="flex flex-col gap-y-2">
      {props.isLoading ? (
        <Skeleton className="h-2.5 w-full rounded-sm" />
      ) : (
        <SegmentedProgress segments={props.segments} showTooltip={!isMobile} />
      )}
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        <LegendItem
          color={STOCK_COLORS.available}
          tLabel="dashboard.stockAvailability.legend.available"
          value={isMobile ? availableSegment?.value : undefined}
        />
        <LegendItem
          color={STOCK_COLORS.lowStock}
          tLabel="dashboard.stockAvailability.legend.lowStock"
          value={isMobile ? lowStockSegment?.value : undefined}
        />
        <LegendItem
          color={STOCK_COLORS.outOfStock}
          tLabel="dashboard.stockAvailability.legend.outOfStock"
          value={isMobile ? outOfStockSegment?.value : undefined}
        />
      </div>
    </div>
  );
}
