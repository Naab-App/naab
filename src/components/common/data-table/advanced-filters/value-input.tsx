import type {
  FilterFieldDefinition,
  FilterOperator
} from '@/@types/common/advanced-filters';
import { useTranslation } from 'react-i18next';
import { MultiSelectValue } from './multi-select-value';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { cn } from '@/utils/common/cn';

const VALUE_CONTROL_WIDTH_CLASS = 'flex-1 min-w-36';

interface ValueInputProps {
  field: FilterFieldDefinition | undefined;
  operator: FilterOperator;
  value: string | number | boolean | string[];
  onChange: (value: string | number | boolean | string[]) => void;
}

export function ValueInput(props: ValueInputProps) {
  const { t } = useTranslation();
  const isMultiSelect =
    props.operator === 'isAnyOf' || props.operator === 'isNoneOf';

  if (props.field?.type === 'enum' && props.field.options) {
    if (isMultiSelect) {
      return (
        <MultiSelectValue
          options={props.field.options}
          value={Array.isArray(props.value) ? props.value : []}
          onChange={props.onChange}
        />
      );
    }

    const selectedOption =
      props.field.options.find(
        (option) => option.value === String(props.value)
      ) ?? props.field.options[0];

    return (
      <Select value={String(props.value)} onValueChange={props.onChange}>
        <SelectTrigger
          className={cn(
            'h-9 gap-2 text-sm px-3 whitespace-nowrap',
            VALUE_CONTROL_WIDTH_CLASS
          )}
        >
          <SelectValue placeholder={t('common.advancedFilter.value')}>
            {selectedOption?.label}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {props.field.options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }

  if (props.field?.type === 'number') {
    return (
      <Input
        type="number"
        size="md"
        className={VALUE_CONTROL_WIDTH_CLASS}
        placeholder={t('common.advancedFilter.value')}
        value={props.value === '' ? '' : String(props.value)}
        onChange={(event) => {
          const value = event.target.value;
          props.onChange(value === '' ? '' : Number(value));
        }}
      />
    );
  }

  if (props.field?.type === 'date') {
    return (
      <Input
        type="date"
        size="md"
        className={VALUE_CONTROL_WIDTH_CLASS}
        value={String(props.value ?? '')}
        onChange={(event) => props.onChange(event.target.value)}
      />
    );
  }

  return (
    <Input
      type="text"
      size="md"
      className={VALUE_CONTROL_WIDTH_CLASS}
      placeholder={t('common.advancedFilter.value')}
      value={String(props.value ?? '')}
      onChange={(event) => props.onChange(event.target.value)}
    />
  );
}
