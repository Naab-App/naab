import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import type { KpiCardData } from '@/components/pages/_app/dashboard/kpi-cards-section/kpi-card/kpi-card';
import { CardHeader } from '@/components/ui/card';
import { cn } from '@/utils/common/cn';

interface KpiCardHeaderProps {
  kpiCard: KpiCardData;
}

export function KpiCardHeader(props: KpiCardHeaderProps) {
  const { t } = useTranslation();
  const { icon: IconComponent, change } = props.kpiCard;

  return (
    <CardHeader className="flex justify-between items-center gap-1 p-0 md:p-0">
      <div className="flex items-center gap-x-2 md:gap-x-2 min-w-0">
        <IconComponent
          className="size-5 md:size-5 text-text-secondary group-hover:text-secondary-foreground transition-colors duration-300 shrink-0"
          weight="duotone"
        />
        <TruncateText
          as="p"
          className="text-text-secondary text-sm md:text-sm font-medium"
        >
          {t(props.kpiCard.titleKey)}
        </TruncateText>
      </div>
      <p
        className={cn(
          'hidden md:block text-sm font-medium px-2.5 py-1 rounded-3xl min-w-8 text-center leading-normal shrink-0',
          change.type === 'increase'
            ? 'bg-secondary text-secondary-foreground'
            : 'bg-error-bg text-error'
        )}
      >
        {change.value}
      </p>
    </CardHeader>
  );
}
