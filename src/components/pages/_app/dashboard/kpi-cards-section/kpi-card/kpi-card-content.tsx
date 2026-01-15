import { CardContent } from '@/components/ui/card';

interface KpiCardContentData {
  value: string;
  description: string;
}

interface KpiCardContentProps {
  props: KpiCardContentData;
}

export function KpiCardContent(props: KpiCardContentProps) {
  const contentProps = props.props;
  return (
    <CardContent className="flex flex-col md:flex-row justify-between items-start md:items-end gap-1 md:gap-2">
      <p className="text-text-primary text-2xl md:text-3xl font-bold">
        {contentProps.value}
      </p>
      <p className="text-text-tertiary text-xs md:text-[13px] font-medium">
        {contentProps.description}
      </p>
    </CardContent>
  );
}
