import type { KpiCardData } from '@/@types/pages/_app/dashboard/kpi-cards-section/kpi-card/kpi-card';
import { SensitiveValue } from '@/components/common/sensitive-value';
import { TruncateText } from '@/components/common/truncate-text';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { useKpiCard } from '@/hooks/pages/_app/dashboard/kpi-card';

interface KpiCardProps {
  kpiCard: KpiCardData;
  className?: string;
}

export function KpiCard(props: KpiCardProps) {
  const kpiCard = useKpiCard(props);

  return (
    <Card
      style={kpiCard.cardStyle}
      className={kpiCard.cardClassName}
      onClick={kpiCard.cardOnClick}
    >
      <CardHeader className="flex justify-between items-center gap-1 p-0">
        <div className="flex items-center gap-x-2 min-w-0">
          <kpiCard.Icon
            className="size-5 text-text-secondary group-hover:text-secondary-foreground transition-colors duration-300 shrink-0"
            weight="duotone"
          />
          <TruncateText
            as="p"
            className="text-text-secondary text-sm font-medium"
          >
            {kpiCard.title}
          </TruncateText>
        </div>
        <SensitiveValue
          value={kpiCard.changeValue}
          as="p"
          className={kpiCard.changeBadgeClassName}
          hideNumbers={kpiCard.sensitiveNumbers}
        />
      </CardHeader>
      <CardContent className="flex flex-col justify-between items-start gap-0 md:gap-1 p-0">
        <SensitiveValue
          value={kpiCard.value}
          as="p"
          className="text-text-primary text-2xl font-bold"
          hideNumbers={kpiCard.sensitiveNumbers}
        />
        <TruncateText
          as="p"
          className="text-text-tertiary text-xs hidden md:block font-medium leading-tight"
        >
          {kpiCard.description}
        </TruncateText>
      </CardContent>
    </Card>
  );
}
