import { ScrollableCardStrip } from '@/components/common/scrollable-card-strip';
import { StatCard } from '@/components/common/stat-card/stat-card';
import { Skeleton } from '@/components/ui/skeleton';
import { useClinic } from '@/hooks/pages/_app/clinic/clinic';

export function ClinicStatsSection() {
  const clinic = useClinic();

  if (clinic.isLoading) {
    return (
      <ScrollableCardStrip className="px-2.5 md:px-6 scroll-ps-2.5 md:scroll-ps-6 scroll-pe-2.5 md:scroll-pe-6">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton
            key={i}
            className="h-28 w-[min(100%,18rem)] shrink-0 rounded-2xl"
          />
        ))}
      </ScrollableCardStrip>
    );
  }

  return (
    <ScrollableCardStrip className="px-2.5 md:px-6 scroll-ps-2.5 md:scroll-ps-6 scroll-pe-2.5 md:scroll-pe-6">
      {clinic.cards.map((card) => (
        <StatCard
          key={card.title}
          title={card.title}
          value={card.value}
          icon={card.icon}
          variant={card.variant}
          sizingPreset="clinic"
          sensitive
        />
      ))}
    </ScrollableCardStrip>
  );
}
