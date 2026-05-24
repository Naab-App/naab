import type { KpiCardData } from '@/@types/pages/_app/dashboard/kpi-cards-section/kpi-card/kpi-card';
import { useTranslation } from 'react-i18next';
import {
  KPI_CARD_MIN_WIDTH_PX,
  KPI_CARD_TWO_COLUMN_CONTAINER_CLASS
} from '@/constants/pages/_app/dashboard/kpi-card';
import { useSensitiveNumbers } from '@/hooks/common/sensitive-numbers';
import { cn } from '@/utils/common/cn';

interface KpiCardPropsHook {
  kpiCard: KpiCardData;
  className?: string;
}

export function useKpiCard(props: KpiCardPropsHook) {
  const { t } = useTranslation();
  const sensitiveNumbers = useSensitiveNumbers();
  const change = props.kpiCard.change;

  return {
    Icon: props.kpiCard.icon,
    title: t(props.kpiCard.titleKey),
    description: t(props.kpiCard.descriptionKey),
    value: props.kpiCard.value,
    changeValue: change.value,
    changeBadgeClassName: cn(
      'hidden md:block text-sm font-medium px-2.5 py-1 rounded-3xl min-w-8 text-center leading-normal shrink-0',
      change.type === 'increase'
        ? 'bg-secondary text-secondary-foreground'
        : 'bg-error-bg text-error'
    ),
    cardStyle: { minWidth: KPI_CARD_MIN_WIDTH_PX } as const,
    cardClassName: cn(
      'group shrink-0 snap-start text-text-primary gap-y-1 md:gap-y-3 border transition-transform duration-300 p-3 md:py-4 md:px-5',
      'flex-[0_0_100%]',
      KPI_CARD_TWO_COLUMN_CONTAINER_CLASS,
      '@[755px]:flex-[0_0_calc((100%-var(--kpi-gap)-var(--kpi-gap))/3-1px)]',
      sensitiveNumbers.hideByDefault ? 'cursor-pointer' : 'cursor-default',
      props.className
    ),
    cardOnClick: sensitiveNumbers.hideByDefault
      ? sensitiveNumbers.toggle
      : undefined,
    sensitiveNumbers
  };
}
