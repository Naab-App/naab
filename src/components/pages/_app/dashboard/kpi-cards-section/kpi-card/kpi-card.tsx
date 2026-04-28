import type { KpiCardData } from '@/@types/pages/_app/dashboard/kpi-cards-section/kpi-card/kpi-card';
import { useTranslation } from 'react-i18next';
import { SensitiveValue } from '@/components/common/sensitive-value/sensitive-value';
import { TruncateText } from '@/components/common/truncate-text';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import {
  getKpiCardMinWidthPx,
  getKpiCardTwoColumnContainerWidthPx
} from '@/components/pages/_app/dashboard/kpi-cards-section/kpi-card/kpi-card-layout';
import { useSensitiveNumbers } from '@/hooks/common/sensitive-numbers';
import { cn } from '@/utils/common/cn';

export type { KpiCardData } from '@/@types/pages/_app/dashboard/kpi-cards-section/kpi-card/kpi-card';

const KPI_CARD_MIN_WIDTH_PX = getKpiCardMinWidthPx();
const KPI_CARD_TWO_COL_CONTAINER_PX = getKpiCardTwoColumnContainerWidthPx();

interface KpiCardProps {
  kpiCard: KpiCardData;
  className?: string;
}

export function KpiCard(props: KpiCardProps) {
  const { t } = useTranslation();
  const sensitiveNumbers = useSensitiveNumbers();
  const { icon: IconComponent, change } = props.kpiCard;

  return (
    <Card
      style={{ minWidth: KPI_CARD_MIN_WIDTH_PX }}
      className={cn(
        'group shrink-0 snap-start text-text-primary gap-y-1 md:gap-y-3 border transition-transform duration-300 p-3 md:py-4 md:px-5',
        'flex-[0_0_100%]',
        `@[${KPI_CARD_TWO_COL_CONTAINER_PX}px]:flex-[0_0_calc((100%-var(--kpi-gap))/2-1px)]`,
        '@[755px]:flex-[0_0_calc((100%-var(--kpi-gap)-var(--kpi-gap))/3-1px)]',
        sensitiveNumbers.hideByDefault ? 'cursor-pointer' : 'cursor-default',
        props.className
      )}
      onClick={
        sensitiveNumbers.hideByDefault ? sensitiveNumbers.toggle : undefined
      }
    >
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
      <CardContent className="flex flex-col justify-between items-start gap-0 md:gap-1 p-0">
        <SensitiveValue
          value={props.kpiCard.value}
          as="p"
          className="text-text-primary text-2xl md:text-2xl font-bold"
          hideNumbers={sensitiveNumbers}
        />
        <p className="text-text-tertiary text-xs hidden md:block font-medium leading-tight line-clamp-1">
          {t(props.kpiCard.descriptionKey)}
        </p>
      </CardContent>
    </Card>
  );
}
