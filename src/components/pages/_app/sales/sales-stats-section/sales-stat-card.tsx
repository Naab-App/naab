import { type Icon } from '@phosphor-icons/react';

import { Card, CardContent } from '@/components/ui/card';

export interface SalesStatCardProps {
  title: string;
  value: string;
  icon: Icon;
}

export function SalesStatCard(props: SalesStatCardProps) {
  const IconComponent = props.icon;

  return (
    <Card className="border flex-1 min-w-70 transition-transform duration-300 hover:scale-[1.02] cursor-default p-3 md:p-4">
      <CardContent className="flex flex-col md:flex-row items-start md:items-center gap-2 md:gap-x-4">
        <div className="flex items-center justify-center size-10 md:size-12 rounded-xl bg-secondary/50">
          <IconComponent className="size-5 md:size-6 text-secondary-foreground" />
        </div>
        <div className="flex flex-col gap-y-0.5 md:gap-y-1">
          <p className="text-text-secondary text-xs md:text-sm font-medium">
            {props.title}
          </p>
          <div className="flex items-center gap-x-2">
            <p className="text-text-primary text-lg md:text-xl font-bold">
              {props.value}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
