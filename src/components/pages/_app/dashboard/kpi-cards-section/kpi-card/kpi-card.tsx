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
  const headerProps = {
    title: props.title,
    icon: props.icon,
    change: props.change
  };

  const contentProps = {
    value: props.value,
    description: props.description
  };

  return (
    <Card className="group min-w-70 flex-1 text-text-primary gap-y-4 border transition-transform duration-300 hover:scale-[1.03] active:scale-[1.025] cursor-default">
      <KpiCardHeader props={headerProps} />
      <KpiCardContent props={contentProps} />
    </Card>
  );
}
