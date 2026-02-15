import { StatCard } from '@/components/common/stat-card/stat-card';
import { useClinic } from '@/hooks/pages/_app/clinic/clinic';

export function ClinicStatsSection() {
  const clinic = useClinic();

  return (
    <div className="flex flex-row gap-4 overflow-x-auto hide-scrollbar">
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
    </div>
  );
}
