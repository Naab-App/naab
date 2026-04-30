import { useRef } from 'react';
import { ScrollableCardStrip } from '@/components/common/scrollable-card-strip';
import { StatCard } from '@/components/common/stat-card/stat-card';
import { type Format, NumberFlow } from '@/components/ui/number-flow';
import { Skeleton } from '@/components/ui/skeleton';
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

export function SalesStatsSection() {
  const salesStatsSection = useSalesStatsSection();
  const hasMounted = useRef(false);
  const shouldAnimate = hasMounted.current;
  if (!hasMounted.current) {
    hasMounted.current = true;
  }

  if (salesStatsSection.isLoading) {
    return (
      <ScrollableCardStrip className="[--stat-gap:1rem] gap-[var(--stat-gap)] px-2.5 md:px-6 scroll-ps-2.5 md:scroll-ps-6 scroll-pe-2.5 md:scroll-pe-6">
        {[0, 1, 2].map((i) => (
          <Skeleton
            key={i}
            className="h-28 w-[min(100%,18rem)] shrink-0 rounded-2xl"
          />
        ))}
      </ScrollableCardStrip>
    );
  }

  return (
    <ScrollableCardStrip className="[--stat-gap:1rem] gap-[var(--stat-gap)] px-2.5 md:px-6 scroll-ps-2.5 md:scroll-ps-6 scroll-pe-2.5 md:scroll-pe-6">
      {salesStatsSection.cards.map((card) => (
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
          sizingPreset="sales"
          sensitive
        />
      ))}
    </ScrollableCardStrip>
  );
}
