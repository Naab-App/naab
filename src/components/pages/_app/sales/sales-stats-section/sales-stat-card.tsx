import { type Icon } from '@phosphor-icons/react';

import { Card, CardContent } from '@/components/ui/card';

export interface SalesStatCardProps {
  title: string;
  value: string;
  icon: Icon;
  change: {
    value: string;
    type: 'increase' | 'decrease';
  };
}

export function SalesStatCard(props: SalesStatCardProps) {
  const Icon = props.icon;

  return (
    <Card className="flex-1 border transition-transform duration-300 hover:scale-[1.02] cursor-pointer p-4">
      <CardContent className="flex items-center gap-x-4">
        <div className="flex items-center justify-center size-12 rounded-xl bg-secondary/50">
          <Icon className="size-6 text-secondary-foreground" />
        </div>
        <div className="flex flex-col gap-y-1">
          <p className="text-text-secondary text-sm font-medium">
            {props.title}
          </p>
          <div className="flex items-center gap-x-2">
            <p className="text-text-primary text-xl font-bold">{props.value}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
