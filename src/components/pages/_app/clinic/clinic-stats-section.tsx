import { StatCard } from '@/components/common/stat-card/stat-card';
import { useClinic } from '@/hooks/pages/_app/clinic/clinic';
import { cn } from '@/utils/common/cn';

export function ClinicStatsSection() {
  const clinic = useClinic();

  return (
    <div className="hidden md:flex md:flex-row md:flex-wrap md:gap-4">
      {clinic.cards.map((card, index) => (
        <div
          key={card.title}
          className={cn(
            'contents',
            index === clinic.cards.length - 1 && 'hidden md:contents'
          )}
        >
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
