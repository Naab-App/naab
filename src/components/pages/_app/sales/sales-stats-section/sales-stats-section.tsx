import NumberFlow, { type Format } from '@number-flow/react';
import { useRef } from 'react';

import { StatCard } from '@/components/common';
import { useSalesStatsSection } from '@/hooks/pages/_app/sales';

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
    <div className="flex flex-row gap-4 overflow-x-auto hide-scrollbar">
      {salesStatsSection.cards.map((card) => (
        <div key={card.title} className="flex shrink-0 flex-1 min-w-52">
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
