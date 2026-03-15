import { ScrollableCardStrip } from '@/components/common/scrollable-card-strip';
import { StatCard } from '@/components/common/stat-card/stat-card';
import { StatCardSkeleton } from '@/components/common/stat-card/stat-card-skeleton';
import { useInitialSkeleton } from '@/hooks/common/use-initial-skeleton';
import { useClinic } from '@/hooks/pages/_app/clinic/clinic';

interface ClinicStatsSectionProps {
  showInitialSkeleton?: boolean;
}

const CLINIC_STATS_SKELETON_COUNT = 5;

export function ClinicStatsSection(props: ClinicStatsSectionProps) {
  const clinic = useClinic();
  const showInitialSkeleton = useInitialSkeleton({
    enabled: props.showInitialSkeleton
  });

  return (
    <ScrollableCardStrip className="px-2.5 md:px-6 scroll-ps-2.5 md:scroll-ps-6 scroll-pe-2.5 md:scroll-pe-6">
      {showInitialSkeleton
        ? Array.from({ length: CLINIC_STATS_SKELETON_COUNT }).map(
            (_, index) => <StatCardSkeleton key={`clinic-stat-${index}`} />
          )
        : clinic.cards.map((card) => (
            <StatCard
              key={card.title}
              title={card.title}
              value={card.value}
              icon={card.icon}
              variant={card.variant}
              sensitive
            />
          ))}
    </ScrollableCardStrip>
  );
}
