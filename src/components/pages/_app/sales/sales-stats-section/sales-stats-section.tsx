import { StatCard } from '@/components/common';
import { useSalesStatsSection } from '@/hooks/pages/_app/sales';

export function SalesStatsSection() {
  const salesStatsSection = useSalesStatsSection();

  return (
    <div className="hidden md:flex md:flex-row md:flex-wrap md:gap-4">
      {salesStatsSection.cards.map((card, index) => (
        <div
          key={card.title}
          className={index > 1 ? 'hidden flex-1 min-w-0 xl:flex' : 'flex flex-1 min-w-0'}
        >
          <StatCard
            title={card.title}
            value={card.value}
            icon={card.icon}
            sensitive
          />
        </div>
      ))}
    </div>
  );
}
