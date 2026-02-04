import { type Icon } from '@phosphor-icons/react';

import { TruncateText } from '@/components/common';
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
  const IconComponent = props.icon;
  return (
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
          {props.title}
        </TruncateText>
      </div>
      <p
        className={cn(
          'hidden md:block text-sm font-medium px-2.5 py-1 rounded-3xl min-w-8 text-center leading-normal shrink-0',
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
