import { StatCard } from '@/components/common/stat-card/stat-card';
import { useTreasury } from '@/hooks/pages/_app/treasury/treasury';

export function TreasuryStatsSection() {
  const treasury = useTreasury();

  return (
    <div className="@container flex w-full min-w-0 overflow-x-auto snap-x snap-proximity hide-scrollbar [--stat-gap:0.375rem] md:[--stat-gap:1rem] gap-[var(--stat-gap)]">
      {treasury.cards.map((card) => (
        <StatCard
          key={card.title}
          title={card.title}
          value={card.value}
          icon={card.icon}
        />
      ))}
    </div>
  );
}
