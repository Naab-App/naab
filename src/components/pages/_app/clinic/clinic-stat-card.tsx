import { type Icon } from '@phosphor-icons/react';

import { SensitiveValue, TruncateText } from '@/components/common';
import { Card, CardContent } from '@/components/ui/card';
import { useHideNumbers } from '@/hooks/common';
import { cn } from '@/utils/common';

export interface ClinicStatCardProps {
  title: string;
  value: string;
  icon: Icon;
  variant?: 'default' | 'success' | 'error';
}

export function ClinicStatCard(props: ClinicStatCardProps) {
  const IconComponent = props.icon;
  const variant = props.variant ?? 'default';
  const displayValue = variant === 'error' ? `-${props.value}` : props.value;
  const hideNumbers = useHideNumbers();

  return (
    <Card
      className={cn(
        'group border flex-1 min-w-0 md:min-w-70 transition-transform duration-300 p-3 md:p-4',
        hideNumbers.hideByDefault ? 'cursor-pointer' : 'cursor-default'
      )}
      onClick={hideNumbers.hideByDefault ? hideNumbers.toggle : undefined}
    >
      <CardContent className="flex flex-row items-center gap-2.5 md:gap-x-4 p-0">
        <div className="flex items-center justify-center size-10 md:size-12 rounded-lg md:rounded-xl bg-secondary/50 shrink-0">
          <IconComponent className="size-5 md:size-6 text-secondary-foreground" />
        </div>
        <div className="flex flex-col gap-y-0.5 md:gap-y-1 min-w-0">
          <TruncateText
            as="p"
            className="text-text-secondary text-sm md:text-sm font-medium"
          >
            {props.title}
          </TruncateText>
          <SensitiveValue
            value={displayValue}
            as="p"
            className="text-lg md:text-xl font-bold text-text-primary"
            hideNumbers={hideNumbers}
          />
        </div>
      </CardContent>
    </Card>
  );
}
