import { ScrollableCardStrip } from '@/components/common/scrollable-card-strip';
import { StatCard } from '@/components/common/stat-card/stat-card';
import { useTreasury } from '@/hooks/pages/_app/treasury/treasury';

export function TreasuryStatsSection() {
  const treasury = useTreasury();

  return (
    <ScrollableCardStrip>
      {treasury.cards.map((card) => (
        <StatCard
          key={card.title}
          title={card.title}
          value={card.value}
          icon={card.icon}
        />
      ))}
    </ScrollableCardStrip>
  );
}
