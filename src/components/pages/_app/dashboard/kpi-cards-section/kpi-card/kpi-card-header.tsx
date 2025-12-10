import { type Icon } from '@phosphor-icons/react';

import { CardHeader } from '@/components/ui/card';
import { cn } from '@/utils/common';

interface KpiCardHeaderProps {
  title: string;
  icon: Icon;
  change: {
    value: string;
    type: 'increase' | 'decrease';
  };
}

export function KpiCardHeader(props: KpiCardHeaderProps) {
  const Icon = props.icon;
  return (
    <CardHeader className="flex justify-between items-center">
      <div className="flex items-center gap-x-2">
        <Icon
          className="size-5 text-text-secondary group-hover:text-secondary-foreground transition-colors duration-300"
          weight="duotone"
        />
        <p className="text-text-secondary text-sm font-medium">{props.title}</p>
      </div>
      <p
        className={cn(
          'text-sm font-medium px-2.5 py-1 rounded-3xl min-w-8 leading-normal',
          props.change.type === 'increase'
            ? 'bg-secondary text-secondary-foreground'
            : 'bg-error-bg text-error'
        )}
      >
        {props.change.value}
      </p>
    </CardHeader>
  );
}
