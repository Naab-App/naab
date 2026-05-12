import { useLayoutEffect } from 'react';
import type { FilterOperator } from '@/@types/common/advanced-filters';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { cn } from '@/utils/common/cn';

const OPERATOR_TRIGGER_WIDTH_CLASS = 'w-28 min-w-28 max-w-28';

interface OperatorSelectProps {
  operators: { value: FilterOperator; labelKey: string; noValue?: boolean }[];
  value: string;
  onChange: (value: string) => void;
}

export function OperatorSelect(props: OperatorSelectProps) {
  const { t } = useTranslation();
  const resolvedOperator =
    props.operators.find((operator) => operator.value === props.value) ??
    props.operators[0];

  useLayoutEffect(() => {
    if (!resolvedOperator) {
      return;
    }
    if (resolvedOperator.value !== props.value) {
      props.onChange(resolvedOperator.value);
    }
  }, [resolvedOperator?.value, props.value, props.onChange]);

  if (!resolvedOperator) {
    return null;
  }

  return (
    <Select value={resolvedOperator.value} onValueChange={props.onChange}>
      <SelectTrigger
        className={cn(
          'h-9 gap-2 text-sm ps-3 pe-2 whitespace-nowrap',
          OPERATOR_TRIGGER_WIDTH_CLASS
        )}
      >
        <SelectValue placeholder={t('common.advancedFilter.operator')}>
          <TruncateText>{t(resolvedOperator.labelKey)}</TruncateText>
        </SelectValue>
      </SelectTrigger>
      <SelectContent
        collisionBoundary={globalThis.document?.documentElement ?? undefined}
        matchTriggerWidth={false}
      >
        {props.operators.map((operator) => (
          <SelectItem key={operator.value} value={operator.value}>
            <TruncateText>{t(operator.labelKey)}</TruncateText>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
