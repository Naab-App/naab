import { SalesStatCard } from './sales-stat-card';
import { useSalesStatsSection } from '@/hooks/pages/_app/sales';

export function SalesStatsSection() {
  const salesStatsSection = useSalesStatsSection();

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
      {salesStatsSection.cards.map((card) => (
        <SalesStatCard
          key={card.title}
          title={card.title}
          value={card.value}
          icon={card.icon}
          change={card.change}
        />
      ))}
    </div>
  );
}
