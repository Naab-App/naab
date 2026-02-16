import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { useRef } from 'react';
import NumberFlow, { type Format } from '@number-flow/react';
import { StatCard } from '@/components/common/stat-card/stat-card';
import { useHorizontalScrollHints } from '@/hooks/common/use-horizontal-scroll-hints';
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
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const scrollHints = useHorizontalScrollHints(scrollContainerRef);
  const shouldAnimate = hasMounted.current;
  if (!hasMounted.current) {
    hasMounted.current = true;
  }

  return (
    <div className="relative w-full">
      <div
        ref={scrollContainerRef}
        className="flex @container w-full min-w-0 overflow-x-auto snap-x snap-proximity hide-scrollbar [--stat-gap:1rem] gap-[var(--stat-gap)] px-2.5 md:px-6 scroll-ps-2.5 md:scroll-ps-6 scroll-pe-2.5 md:scroll-pe-6"
      >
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
            sensitive
          />
        ))}
      </div>
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-y-0 left-2 z-10 flex items-center transition-opacity duration-300 ${
          scrollHints.showLeft ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <CaretLeftIcon
          className="size-4 text-text-secondary animate-scroll-hint-left"
          weight="bold"
        />
      </div>
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-y-0 right-2 z-10 flex items-center transition-opacity duration-300 ${
          scrollHints.showRight ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <CaretRightIcon
          className="size-4 text-text-secondary animate-scroll-hint-right"
          weight="bold"
        />
      </div>
    </div>
  );
}
