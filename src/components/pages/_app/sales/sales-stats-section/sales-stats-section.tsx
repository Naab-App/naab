import { useSalesStatsSection } from '@/hooks/pages/_app/sales';

import { SalesStatCard } from './sales-stat-card';

export function SalesStatsSection() {
  const salesStatsSection = useSalesStatsSection();

  return (
    <div className="flex gap-x-4">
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
