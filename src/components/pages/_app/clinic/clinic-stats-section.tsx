import { ClinicStatCard } from './clinic-stat-card';
import { useClinic } from '@/hooks/pages/_app/clinic';

export function ClinicStatsSection() {
  const clinic = useClinic();

  return (
    <div className="grid grid-cols-2 md:flex md:flex-row gap-2 md:gap-4 md:flex-wrap [&>*:nth-child(n+3)]:hidden md:[&>*:nth-child(n+3)]:flex">
      {clinic.cards.map((card) => (
        <ClinicStatCard
          key={card.title}
          title={card.title}
          value={card.value}
          icon={card.icon}
        />
      ))}
    </div>
  );
}
