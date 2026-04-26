import type { Segment } from '@/@types/pages/_app/dashboard/stock-availability-section/stock-progress-with-legend';
import { useTranslation } from 'react-i18next';
import { SegmentedProgress } from '@/components/ui/segmented-progress';
import { Skeleton } from '@/components/ui/skeleton';
import { STOCK_COLORS } from '@/constants/pages/_app/dashboard';
import { useBreakpoint } from '@/hooks/common/breakpoint';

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
  const { t } = useTranslation();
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
          label={t('dashboard.stockAvailability.legend.available')}
          value={isMobile ? availableSegment?.value : undefined}
        />
        <LegendItem
          color={STOCK_COLORS.lowStock}
          label={t('dashboard.stockAvailability.legend.lowStock')}
          value={isMobile ? lowStockSegment?.value : undefined}
        />
        <LegendItem
          color={STOCK_COLORS.outOfStock}
          label={t('dashboard.stockAvailability.legend.outOfStock')}
          value={isMobile ? outOfStockSegment?.value : undefined}
        />
      </div>
    </div>
  );
}
