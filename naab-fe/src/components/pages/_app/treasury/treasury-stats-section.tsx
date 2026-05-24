import { ScrollableCardStrip } from '@/components/common/scrollable-card-strip';
import { StatCardStripSkeleton } from '@/components/common/stat-card-strip-skeleton';
import { StatCard } from '@/components/common/stat-card/stat-card';
import { useTreasuryStatsSection } from '@/hooks/pages/_app/treasury/treasury-stats-section';

const STRIP_CLASSNAME =
  'px-2.5 md:px-6 scroll-ps-2.5 md:scroll-ps-6 scroll-pe-2.5 md:scroll-pe-6';

export function TreasuryStatsSection() {
  const treasuryStatsSection = useTreasuryStatsSection();

  if (treasuryStatsSection.isLoading) {
    return <StatCardStripSkeleton count={3} className={STRIP_CLASSNAME} />;
  }

  return (
    <ScrollableCardStrip className={STRIP_CLASSNAME}>
      {treasuryStatsSection.cards.map((card) => (
        <StatCard key={card.title} {...card} sizingPreset="treasury" />
      ))}
    </ScrollableCardStrip>
  );
}
