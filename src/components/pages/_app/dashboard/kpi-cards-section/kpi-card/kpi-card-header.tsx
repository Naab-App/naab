import { type Icon } from '@phosphor-icons/react';

import { CardHeader } from '@/components/ui/card';
import { cn } from '@/utils/common';

interface KpiCardHeaderData {
  title: string;
  icon: Icon;
  change: {
    value: string;
    type: 'increase' | 'decrease';
  };
}

interface KpiCardHeaderProps {
  props: KpiCardHeaderData;
}

export function KpiCardHeader(props: KpiCardHeaderProps) {
  const headerProps = props.props;
  const IconComponent = headerProps.icon;
  return (
    <CardHeader className="flex justify-between items-center">
      <div className="flex items-center gap-x-2">
        <IconComponent
          className="size-5 text-text-secondary group-hover:text-secondary-foreground transition-colors duration-300"
          weight="duotone"
        />
        <p className="text-text-secondary text-sm font-medium">
          {headerProps.title}
        </p>
      </div>
      <p
        className={cn(
          'text-sm font-medium px-2.5 py-1 rounded-3xl min-w-8 text-center leading-normal',
          headerProps.change.type === 'increase'
            ? 'bg-secondary text-secondary-foreground'
            : 'bg-error-bg text-error'
        )}
      >
        {headerProps.change.value}
      </p>
    </CardHeader>
  );
}
