import { type Icon } from '@phosphor-icons/react';

import { KpiCardContent } from './kpi-card-content';
import { KpiCardHeader } from './kpi-card-header';
import { Card } from '@/components/ui/card';
import { useHideNumbers } from '@/hooks/common';
import { cn } from '@/utils/common';

export interface KpiCardProps {
  title: string;
  description: string;
  value: string;
  icon: Icon;
  change: {
    value: string;
    type: 'increase' | 'decrease';
  };
  className?: string;
}

export function KpiCard(props: KpiCardProps) {
  const hideNumbers = useHideNumbers();

  return (
    <Card
      className={cn(
        'group md:min-w-52 flex-1 text-text-primary gap-y-1 md:gap-y-3 border transition-transform duration-300 p-3 md:py-4 md:px-5',
        hideNumbers.hideByDefault ? 'cursor-pointer' : 'cursor-default',
        props.className
      )}
      onClick={hideNumbers.hideByDefault ? hideNumbers.toggle : undefined}
    >
      <KpiCardHeader
        title={props.title}
        icon={props.icon}
        change={props.change}
      />
      <KpiCardContent value={props.value} description={props.description} hideNumbers={hideNumbers} />
    </Card>
  );
}
