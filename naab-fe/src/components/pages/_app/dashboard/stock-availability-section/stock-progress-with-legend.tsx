import type { Segment } from '@/@types/pages/_app/dashboard/stock-availability-section/stock-progress-with-legend';
import { SegmentedProgress } from '@/components/ui/segmented-progress';
import { Skeleton } from '@/components/ui/skeleton';
import { useStockProgressWithLegend } from '@/hooks/pages/_app/dashboard/stock-progress-with-legend';

interface LegendItemProps {
  color: string;
  label: string;
  value?: number;
}

function LegendItem(props: LegendItemProps) {
  return (
    <div className="flex items-center gap-x-1.5">
      <div
        className="size-2.5 rounded-sm"
        style={{ backgroundColor: props.color }}
      />
      <span className="text-text-secondary text-xs">
        {props.value !== undefined && (
          <span className="font-medium text-foreground">{props.value} </span>
        )}
        {props.label}
      </span>
    </div>
  );
}

interface StockProgressWithLegendProps {
  segments: Segment[];
  isLoading?: boolean;
}

export function StockProgressWithLegend(props: StockProgressWithLegendProps) {
  const stockProgressWithLegend = useStockProgressWithLegend({
    segments: props.segments
  });

  return (
    <div className="flex flex-col gap-y-2">
      {props.isLoading ? (
        <Skeleton className="h-2.5 w-full rounded-sm" />
      ) : (
        <SegmentedProgress
          segments={props.segments}
          showTooltip={stockProgressWithLegend.showTooltip}
        />
      )}
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {stockProgressWithLegend.legendItems.map((item) => (
          <LegendItem
            key={item.color}
            color={item.color}
            label={item.label}
            value={item.value}
          />
        ))}
      </div>
    </div>
  );
}
