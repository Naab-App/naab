import type { Segment } from '@/@types/pages/_app/dashboard/stock-availability-section/stock-progress-with-legend';
import { useBreakpoint } from '@/hooks/common/breakpoint';

interface UseStockProgressWithLegendOptions {
  segments: Segment[];
}

export type StockProgressWithLegendHook = ReturnType<
  typeof useStockProgressWithLegend
>;

export function useStockProgressWithLegend(
  options: UseStockProgressWithLegendOptions
) {
  const { isDesktop } = useBreakpoint();
  const showLegendValues = !isDesktop;

  const legendItems = options.segments.map((segment) => ({
    color: segment.color,
    label: segment.label ?? '',
    value: showLegendValues ? segment.value : undefined
  }));

  return {
    showTooltip: isDesktop,
    legendItems
  };
}
