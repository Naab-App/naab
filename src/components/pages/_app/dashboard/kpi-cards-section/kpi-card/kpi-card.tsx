import { type Icon } from '@phosphor-icons/react';

import { KpiCardContent } from './kpi-card-content';
import { KpiCardHeader } from './kpi-card-header';
import { Card } from '@/components/ui/card';

export interface KpiCardProps {
  title: string;
  description: string;
  value: string;
  icon: Icon;
  change: {
    value: string;
    type: 'increase' | 'decrease';
  };
}

export function KpiCard(props: KpiCardProps) {
  return (
    <Card className="group md:min-w-52 flex-1 text-text-primary gap-y-1 md:gap-y-3 border transition-transform duration-300 cursor-default p-3 md:py-4 md:px-5">
      <KpiCardHeader
        title={props.title}
        icon={props.icon}
        change={props.change}
      />
      <KpiCardContent value={props.value} description={props.description} />
    </Card>
  );
}
