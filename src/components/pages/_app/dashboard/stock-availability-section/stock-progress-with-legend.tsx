import { LegendItem } from '@/components/pages/_app/dashboard/stock-availability-section/legend-item';
import { SegmentedProgress } from '@/components/ui/segmented-progress';
import { STOCK_COLORS } from '@/constants/pages/_app/dashboard';

interface Segment {
  value: number;
  color: string;
  label?: string;
}

interface StockProgressWithLegendProps {
  segments: Segment[];
}

export function StockProgressWithLegend(props: StockProgressWithLegendProps) {
  return (
    <div className="flex flex-col gap-y-2">
      <SegmentedProgress segments={props.segments} />
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        <LegendItem
          color={STOCK_COLORS.available}
          tLabel="dashboard.stockAvailability.legend.available"
        />
        <LegendItem
          color={STOCK_COLORS.lowStock}
          tLabel="dashboard.stockAvailability.legend.lowStock"
        />
        <LegendItem
          color={STOCK_COLORS.outOfStock}
          tLabel="dashboard.stockAvailability.legend.outOfStock"
        />
      </div>
    </div>
  );
}
