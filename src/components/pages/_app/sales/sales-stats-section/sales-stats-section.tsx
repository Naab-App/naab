import { useRef } from 'react';
import NumberFlow, { type Format } from '@number-flow/react';
import { StatCard } from '@/components/common/stat-card/stat-card';
import { useSalesStatsSection } from '@/hooks/pages/_app/sales/sales-stats-section';

const CURRENCY_FORMAT: Format = {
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

  return (
    <div className="hidden md:flex md:flex-row md:flex-wrap md:gap-4">
      {salesStatsSection.cards.map((card, index) => (
        <div
          key={card.title}
          className={
            index > 1 ? 'hidden flex-1 min-w-0 xl:flex' : 'flex flex-1 min-w-0'
          }
        >
          <StatCard
            title={card.title}
            value={
              card.format === 'currency' ? (
                <NumberFlow
                  value={card.value}
                  locales="en-IL"
                  format={CURRENCY_FORMAT}
                  prefix="₪"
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
        </div>
      ))}
    </div>
  );
}
