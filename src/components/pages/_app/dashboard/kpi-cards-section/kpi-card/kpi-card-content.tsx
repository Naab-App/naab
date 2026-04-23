import { useTranslation } from 'react-i18next';
import type { HideNumbersState } from '@/components/common/sensitive-section/sensitive-section.types';
import { SensitiveValue } from '@/components/common/sensitive-value/sensitive-value';
import type { KpiCardData } from '@/components/pages/_app/dashboard/kpi-cards-section/kpi-card/kpi-card';
import { CardContent } from '@/components/ui/card';

interface KpiCardContentProps {
  kpiCard: KpiCardData;
  hideNumbers: HideNumbersState;
}

export function KpiCardContent(props: KpiCardContentProps) {
  const { t } = useTranslation();

  return (
    <CardContent className="flex flex-col justify-between items-start gap-0 md:gap-1 p-0">
      <SensitiveValue
        value={props.kpiCard.value}
        as="p"
        className="text-text-primary text-2xl md:text-2xl font-bold"
        hideNumbers={props.hideNumbers}
      />
      <p className="text-text-tertiary text-xs hidden md:block font-medium leading-tight line-clamp-1">
        {t(props.kpiCard.descriptionKey)}
      </p>
    </CardContent>
  );
}
