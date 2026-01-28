import { TreasuryStatCard } from './treasury-stat-card';
import { useTreasury } from '@/hooks/pages/_app/treasury';

export function TreasuryStatsSection() {
  const treasury = useTreasury();

  return (
    <div className="grid grid-cols-2 md:flex md:flex-row gap-2 md:gap-4 md:flex-wrap [&>*:nth-child(n+3)]:hidden md:[&>*:nth-child(n+3)]:flex">
      {treasury.cards.map((card) => (
        <TreasuryStatCard
          key={card.title}
          title={card.title}
          value={card.value}
          icon={card.icon}
        />
      ))}
    </div>
  );
}
