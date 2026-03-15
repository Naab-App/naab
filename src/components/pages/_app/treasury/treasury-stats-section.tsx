import { ScrollableCardStrip } from '@/components/common/scrollable-card-strip';
import { StatCard } from '@/components/common/stat-card/stat-card';
import { StatCardSkeleton } from '@/components/common/stat-card/stat-card-skeleton';
import { useInitialSkeleton } from '@/hooks/common/use-initial-skeleton';
import { useTreasury } from '@/hooks/pages/_app/treasury/treasury';

interface TreasuryStatsSectionProps {
  showInitialSkeleton?: boolean;
}

const TREASURY_STATS_SKELETON_COUNT = 3;

export function TreasuryStatsSection(props: TreasuryStatsSectionProps) {
  const treasury = useTreasury();
  const showInitialSkeleton = useInitialSkeleton({
    enabled: props.showInitialSkeleton
  });

  return (
    <ScrollableCardStrip>
      {showInitialSkeleton
        ? Array.from({ length: TREASURY_STATS_SKELETON_COUNT }).map(
            (_, index) => <StatCardSkeleton key={`treasury-stat-${index}`} />
          )
        : treasury.cards.map((card) => (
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
