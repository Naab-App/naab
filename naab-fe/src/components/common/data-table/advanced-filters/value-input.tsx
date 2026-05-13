import { useLayoutEffect } from 'react';
import type {
  FilterFieldDefinition,
  FilterFieldOption,
  FilterOperator
} from '@/@types/common/advanced-filters';
import { useTranslation } from 'react-i18next';
import { MultiSelectValue } from './multi-select-value';
import { TruncateText } from '@/components/common/truncate-text';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { resolveAutoFocus } from '@/utils/common/can-auto-focus';
import { cn } from '@/utils/common/cn';

const VALUE_CONTROL_WIDTH_CLASS = 'flex-1 min-w-36';

interface ValueInputProps {
  field: FilterFieldDefinition | undefined;
  operator: FilterOperator;
  value: string | number | boolean | string[];
  onChange: (value: string | number | boolean | string[]) => void;
  isFirstValueFocusTarget?: boolean;
  exclusiveOverlayKey?: string;
}

interface EnumSingleSelectValueProps {
  options: FilterFieldOption[];
  value: string | number | boolean | string[];
  onChange: (value: string) => void;
  isFirstValueFocusTarget?: boolean;
}

function EnumSingleSelectValue(props: EnumSingleSelectValueProps) {
  const { t } = useTranslation();
  const resolvedOption =
    props.options.find((option) => option.value === String(props.value)) ??
    props.options[0];
  const shouldAutoFocus = resolveAutoFocus(!!props.isFirstValueFocusTarget);

  useLayoutEffect(() => {
    if (resolvedOption.value !== String(props.value)) {
      props.onChange(resolvedOption.value);
    }
  }, [resolvedOption.value, props.value, props.onChange]);

  const firstValueMark = shouldAutoFocus
    ? ({ 'data-advanced-filter-first-value': '' } as const)
    : {};

  return (
    <Select value={resolvedOption.value} onValueChange={props.onChange}>
      <SelectTrigger
        className={cn(
          'h-9 gap-2 text-sm ps-3 pe-2 whitespace-nowrap',
          VALUE_CONTROL_WIDTH_CLASS
        )}
        autoFocus={shouldAutoFocus}
        {...firstValueMark}
      >
        <SelectValue placeholder={t('common.advancedFilter.value')}>
          <TruncateText>{resolvedOption.label}</TruncateText>
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {props.options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            <TruncateText>{option.label}</TruncateText>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function ValueInput(props: ValueInputProps) {
  const { t } = useTranslation();
  const isMultiSelect =
    props.operator === 'isAnyOf' || props.operator === 'isNoneOf';
  const shouldAutoFocus = resolveAutoFocus(!!props.isFirstValueFocusTarget);
  const firstValueMark = shouldAutoFocus
    ? ({ 'data-advanced-filter-first-value': '' } as const)
    : {};
  const inputProps = {
    size: 'md' as const,
    className: VALUE_CONTROL_WIDTH_CLASS,
    autoFocus: shouldAutoFocus,
    ...firstValueMark
  };

  if (props.field?.type === 'enum') {
    const options = props.field.options ?? [];
    if (options.length === 0) {
      return null;
    }
    if (isMultiSelect) {
      return (
        <MultiSelectValue
          options={options}
          value={Array.isArray(props.value) ? props.value : []}
          onChange={props.onChange}
          isFirstValueFocusTarget={props.isFirstValueFocusTarget}
          exclusiveOverlayKey={props.exclusiveOverlayKey}
        />
      );
    }

    return (
      <EnumSingleSelectValue
        options={options}
        value={props.value}
        onChange={props.onChange}
        isFirstValueFocusTarget={props.isFirstValueFocusTarget}
      />
    );
  }

  if (props.field?.type === 'number') {
    return (
      <Input
        type="number"
        {...inputProps}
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
        {...inputProps}
        value={String(props.value ?? '')}
        onChange={(event) => props.onChange(event.target.value)}
      />
    );
  }

  return (
    <Input
      type="text"
      {...inputProps}
      placeholder={t('common.advancedFilter.value')}
      value={String(props.value ?? '')}
      onChange={(event) => props.onChange(event.target.value)}
    />
  );
}
