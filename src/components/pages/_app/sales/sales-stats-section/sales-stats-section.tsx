import { useRef } from 'react';
import NumberFlow, { type Format } from '@number-flow/react';
import { ScrollableCardStrip } from '@/components/common/scrollable-card-strip';
import { StatCard } from '@/components/common/stat-card/stat-card';
import { StatCardSkeleton } from '@/components/common/stat-card/stat-card-skeleton';
import { useInitialSkeleton } from '@/hooks/common/use-initial-skeleton';
import { useSalesStatsSection } from '@/hooks/pages/_app/sales/sales-stats-section';

const CURRENCY_FORMAT: Format = {
  style: 'currency',
  currency: 'ILS',
  currencyDisplay: 'symbol',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
};

const INTEGER_FORMAT: Format = {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
  useGrouping: false
};

interface SalesStatsSectionProps {
  showInitialSkeleton?: boolean;
}

const SALES_STATS_SKELETON_COUNT = 3;

export function SalesStatsSection(props: SalesStatsSectionProps) {
  const salesStatsSection = useSalesStatsSection();
  const showInitialSkeleton = useInitialSkeleton({
    enabled: props.showInitialSkeleton
  });
  const hasMounted = useRef(false);
  const shouldAnimate = hasMounted.current;
  if (!hasMounted.current) {
    hasMounted.current = true;
  }

  return (
    <ScrollableCardStrip className="[--stat-gap:1rem] gap-[var(--stat-gap)] px-2.5 md:px-6 scroll-ps-2.5 md:scroll-ps-6 scroll-pe-2.5 md:scroll-pe-6">
      {showInitialSkeleton
        ? Array.from({ length: SALES_STATS_SKELETON_COUNT }).map(
            (_, index) => <StatCardSkeleton key={`sales-stat-${index}`} />
          )
        : salesStatsSection.cards.map((card) => (
            <StatCard
              key={card.title}
              title={card.title}
              value={
                card.format === 'currency' ? (
                  <NumberFlow
                    value={card.value}
                    format={CURRENCY_FORMAT}
                    animated={shouldAnimate}
                    className="tabular-nums"
                  />
                ) : (
                  <NumberFlow
                    value={card.value}
                    format={INTEGER_FORMAT}
                    animated={shouldAnimate}
                    className="tabular-nums"
                  />
                )
              }
              icon={card.icon}
              sensitive
            />
          ))}
    </ScrollableCardStrip>
  );
}
