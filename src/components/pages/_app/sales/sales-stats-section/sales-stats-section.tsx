import { SalesStatCard } from './sales-stat-card';
import { useSalesStatsSection } from '@/hooks/pages/_app/sales';

export function SalesStatsSection() {
  const salesStatsSection = useSalesStatsSection();

  return (
    <div className="hidden md:flex md:flex-row md:flex-wrap md:gap-4">
      {salesStatsSection.cards.map((card) => (
        <SalesStatCard
          key={card.title}
          title={card.title}
          value={card.value}
          icon={card.icon}
        />
      ))}
    </div>
  );
}
