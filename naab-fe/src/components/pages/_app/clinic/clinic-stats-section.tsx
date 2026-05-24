import { ScrollableCardStrip } from '@/components/common/scrollable-card-strip';
import { StatCardStripSkeleton } from '@/components/common/stat-card-strip-skeleton';
import { StatCard } from '@/components/common/stat-card/stat-card';
import { useClinicStatsSection } from '@/hooks/pages/_app/clinic/clinic-stats-section';

const STRIP_CLASSNAME =
  'px-2.5 md:px-6 scroll-ps-2.5 md:scroll-ps-6 scroll-pe-2.5 md:scroll-pe-6';

export function ClinicStatsSection() {
  const clinicStatsSection = useClinicStatsSection();

  if (clinicStatsSection.isLoading) {
    return <StatCardStripSkeleton count={5} className={STRIP_CLASSNAME} />;
  }

  return (
    <ScrollableCardStrip className={STRIP_CLASSNAME}>
      {clinicStatsSection.cards.map((card) => (
        <StatCard
          key={card.title}
          {...card}
          sizingPreset="clinic"
          sensitive
        />
      ))}
    </ScrollableCardStrip>
  );
}
