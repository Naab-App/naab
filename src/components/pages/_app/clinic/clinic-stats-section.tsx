import { ClinicStatCard } from './clinic-stat-card';
import { useClinic } from '@/hooks/pages/_app/clinic';
import { cn } from '@/utils/common';

export function ClinicStatsSection() {
  const clinic = useClinic();

  return (
    <div className="grid grid-cols-2 md:flex md:flex-row gap-2 md:gap-4 md:flex-wrap">
      {clinic.cards.map((card, index) => (
        <div
          key={card.title}
          className={cn('contents', index === clinic.cards.length - 1 && 'hidden md:contents')}
        >
          <ClinicStatCard
            title={card.title}
            value={card.value}
            icon={card.icon}
            variant={card.variant}
          />
        </div>
      ))}
    </div>
  );
}
