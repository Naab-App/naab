import { ScrollableCardStrip } from '@/components/common/scrollable-card-strip';
import { StatCard } from '@/components/common/stat-card/stat-card';
import { useClinic } from '@/hooks/pages/_app/clinic/clinic';

export function ClinicStatsSection() {
  const clinic = useClinic();

  return (
    <ScrollableCardStrip className="px-2.5 md:px-6 scroll-ps-2.5 md:scroll-ps-6 scroll-pe-2.5 md:scroll-pe-6">
      {clinic.cards.map((card) => (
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
