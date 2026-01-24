import { CardContent } from '@/components/ui/card';

interface KpiCardContentProps {
  value: string;
  description: string;
}

export function KpiCardContent(props: KpiCardContentProps) {
  return (
    <CardContent className="flex flex-col justify-between items-start gap-0 md:gap-1 p-0">
      <p className="text-text-primary text-2xl md:text-2xl font-bold">
        {props.value}
      </p>
      <p className="text-text-tertiary text-xs hidden md:block font-medium leading-tight line-clamp-1">
        {props.description}
      </p>
    </CardContent>
  );
}
