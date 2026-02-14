import { StatCard } from '@/components/common/stat-card/stat-card';
import { useClinic } from '@/hooks/pages/_app/clinic/clinic';
import { cn } from '@/utils/common/cn';

export function ClinicStatsSection() {
  const clinic = useClinic();

  return (
    <div className="flex flex-row gap-4 overflow-x-auto hide-scrollbar">
      {clinic.cards.map((card) => (
        <div key={card.title} className="flex shrink-0 flex-1 min-w-52">
          <StatCard
            title={card.title}
            value={card.value}
            icon={card.icon}
            variant={card.variant}
            sensitive
          />
        </div>
      ))}
    </div>
  );
}
