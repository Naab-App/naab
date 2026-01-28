import { SalesStatCard } from './sales-stat-card';
import { useSalesStatsSection } from '@/hooks/pages/_app/sales';

export function SalesStatsSection() {
  const salesStatsSection = useSalesStatsSection();

  return (
    <div className="grid grid-cols-2 md:flex md:flex-row gap-2 md:gap-4 md:flex-wrap [&>*:nth-child(n+3)]:hidden md:[&>*:nth-child(n+3)]:flex">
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
