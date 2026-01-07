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
    <CardContent className="flex justify-between items-end">
      <p className="text-text-primary text-3xl font-bold">{contentProps.value}</p>
      <p className="text-text-tertiary text-[13px] font-medium">
        {contentProps.description}
      </p>
    </CardContent>
  );
}
