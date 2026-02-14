import type { Icon } from '@phosphor-icons/react';
import { KpiCardContent } from '@/components/pages/_app/dashboard/kpi-cards-section/kpi-card/kpi-card-content';
import { KpiCardHeader } from '@/components/pages/_app/dashboard/kpi-cards-section/kpi-card/kpi-card-header';
import { Card } from '@/components/ui/card';
import { useSensitiveNumbers } from '@/hooks/common/use-sensitive-numbers';
import { cn } from '@/utils/common/cn';

export interface KpiCardData {
  titleKey: string;
  descriptionKey: string;
  value: string;
  icon: Icon;
  change: {
    value: string;
    type: 'increase' | 'decrease';
  };
}

export interface KpiCardProps {
  kpiCard: KpiCardData;
  className?: string;
}

export function KpiCard(props: KpiCardProps) {
  const sensitiveNumbers = useSensitiveNumbers();

  return (
    <Card
      className={cn(
        'group shrink-0 snap-start text-text-primary gap-y-1 md:gap-y-3 border transition-transform duration-300 p-3 md:py-4 md:px-5',
        'flex-[0_0_100%]',
        '@[334px]:flex-[0_0_calc(50%-0.5*var(--kpi-gap))]',
        '@[752px]:flex-[0_0_calc(33.333%-0.667*var(--kpi-gap))]',
        sensitiveNumbers.hideByDefault ? 'cursor-pointer' : 'cursor-default',
        props.className
      )}
      onClick={
        sensitiveNumbers.hideByDefault ? sensitiveNumbers.toggle : undefined
      }
    >
      <KpiCardHeader kpiCard={props.kpiCard} />
      <KpiCardContent kpiCard={props.kpiCard} hideNumbers={sensitiveNumbers} />
    </Card>
  );
}
