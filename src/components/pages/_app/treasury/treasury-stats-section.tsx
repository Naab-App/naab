import { ScrollableCardStrip } from '@/components/common/scrollable-card-strip';
import { StatCard } from '@/components/common/stat-card/stat-card';
import { Skeleton } from '@/components/ui/skeleton';
import { useTreasury } from '@/hooks/pages/_app/treasury/treasury';

export function TreasuryStatsSection() {
  const treasury = useTreasury();

  if (treasury.isLoading) {
    return (
      <ScrollableCardStrip>
        {[0, 1, 2].map((i) => (
          <Skeleton
            key={i}
            className="h-28 w-[min(100%,18rem)] shrink-0 rounded-2xl"
          />
        ))}
      </ScrollableCardStrip>
    );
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
