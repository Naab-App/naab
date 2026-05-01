import { ScrollableCardStrip } from '@/components/common/scrollable-card-strip';
import { StatCardStripSkeleton } from '@/components/common/stat-card-strip-skeleton';
import { StatCard } from '@/components/common/stat-card/stat-card';
import { useTreasury } from '@/hooks/pages/_app/treasury/treasury';

export function TreasuryStatsSection() {
  const treasury = useTreasury();

  if (treasury.isLoading) {
    return <StatCardStripSkeleton count={3} />;
  }

  return (
    <ScrollableCardStrip>
      {treasury.cards.map((card) => (
        <StatCard
          key={card.title}
          title={card.title}
          value={card.value}
          icon={card.icon}
          sizingPreset="treasury"
        />
      ))}
    </ScrollableCardStrip>
  );
}
