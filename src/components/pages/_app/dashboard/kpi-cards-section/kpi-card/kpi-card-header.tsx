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
    <CardHeader className="flex justify-between items-start md:items-center gap-2">
      <div className="flex items-center gap-x-1.5 md:gap-x-2 min-w-0">
        <IconComponent
          className="size-4 md:size-5 text-text-secondary group-hover:text-secondary-foreground transition-colors duration-300 shrink-0"
          weight="duotone"
        />
        <p className="text-text-secondary text-xs md:text-sm font-medium truncate">
          {headerProps.title}
        </p>
      </div>
      <p
        className={cn(
          'text-xs md:text-sm font-medium px-2 md:px-2.5 py-0.5 md:py-1 rounded-3xl min-w-6 md:min-w-8 text-center leading-normal shrink-0',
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
