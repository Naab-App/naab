import { CardContent } from '@/components/ui/card';

interface KpiCardContentProps {
  value: string;
  description: string;
}

export function KpiCardContent(props: KpiCardContentProps) {
  return (
    <CardContent className="flex justify-between items-end">
      <p className="text-text-primary text-3xl font-bold">{props.value}</p>
      <p className="text-text-tertiary text-[13px] font-medium">
        {props.description}
      </p>
    </CardContent>
  );
}
