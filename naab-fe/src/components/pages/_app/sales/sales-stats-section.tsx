import { ScrollableCardStrip } from '@/components/common/scrollable-card-strip';
import { StatCardStripSkeleton } from '@/components/common/stat-card-strip-skeleton';
import { StatCard } from '@/components/common/stat-card/stat-card';
import { useSalesStatsSection } from '@/hooks/pages/_app/sales/sales-stats-section';

const STRIP_CLASSNAME =
  '[--stat-gap:1rem] gap-[var(--stat-gap)] px-2.5 md:px-6 scroll-ps-2.5 md:scroll-ps-6 scroll-pe-2.5 md:scroll-pe-6';

export function SalesStatsSection() {
  const salesStatsSection = useSalesStatsSection();

  if (salesStatsSection.isLoading) {
    return <StatCardStripSkeleton count={3} className={STRIP_CLASSNAME} />;
  }

  return (
    <ScrollableCardStrip className={STRIP_CLASSNAME}>
      {salesStatsSection.cards.map((card) => (
        <StatCard
          key={card.title}
          {...card}
          sizingPreset="sales"
          sensitive
        />
      ))}
    </ScrollableCardStrip>
  );
}
