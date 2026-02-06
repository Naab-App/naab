import { SensitiveValue } from '@/components/common';
import { CardContent } from '@/components/ui/card';
import type { useHideNumbers } from '@/hooks/common';

type HideNumbersState = ReturnType<typeof useHideNumbers>;

interface KpiCardContentProps {
  value: string;
  description: string;
  hideNumbers: HideNumbersState;
}

export function KpiCardContent(props: KpiCardContentProps) {
  return (
    <CardContent className="flex flex-col justify-between items-start gap-0 md:gap-1 p-0">
      <SensitiveValue
        value={props.value}
        as="p"
        className="text-text-primary text-2xl md:text-2xl font-bold"
        hideNumbers={props.hideNumbers}
      />
      <p className="text-text-tertiary text-xs hidden md:block font-medium leading-tight line-clamp-1">
        {props.description}
      </p>
    </CardContent>
  );
}
