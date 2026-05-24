import type { FilterOperator } from '@/@types/common/advanced-filters';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger
} from '@/components/ui/select';
import { cn } from '@/utils/common/cn';

const OPERATOR_TRIGGER_WIDTH_CLASS = 'w-28 min-w-28 max-w-28';

interface OperatorSelectProps {
  operators: { value: FilterOperator; labelKey: string }[];
  value: string;
  onChange: (value: string) => void;
}

export function OperatorSelect(props: OperatorSelectProps) {
  const { t } = useTranslation();
  const selectedOperator = props.operators.find(
    (operator) => operator.value === props.value
  );

  return (
    <Select value={props.value} onValueChange={props.onChange}>
      <SelectTrigger
        className={cn(
          'h-9 gap-2 text-sm ps-3 pe-2 whitespace-nowrap',
          OPERATOR_TRIGGER_WIDTH_CLASS
        )}
      >
        <TruncateText className="whitespace-nowrap">
          {selectedOperator ? t(selectedOperator.labelKey) : ''}
        </TruncateText>
      </SelectTrigger>
      <SelectContent>
        {props.operators.map((operator) => (
          <SelectItem key={operator.value} value={operator.value}>
            <TruncateText>{t(operator.labelKey)}</TruncateText>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
