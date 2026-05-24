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

const VALUE_CONTROL_CLASS = 'flex-1 min-w-36';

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

function valueControlFocusProps(isFirstValueFocusTarget?: boolean) {
  const autoFocus = resolveAutoFocus(!!isFirstValueFocusTarget);
  return {
    autoFocus,
    ...(autoFocus ? ({ 'data-advanced-filter-first-value': '' } as const) : {})
  };
}

function EnumSingleSelectValue(props: EnumSingleSelectValueProps) {
  const { t } = useTranslation();
  const focus = valueControlFocusProps(props.isFirstValueFocusTarget);
  const selected =
    props.options.find((option) => option.value === String(props.value)) ??
    props.options[0];

  useLayoutEffect(() => {
    if (selected.value !== String(props.value)) {
      props.onChange(selected.value);
    }
  }, [selected.value, props.value, props.onChange]);

  return (
    <Select value={selected.value} onValueChange={props.onChange}>
      <SelectTrigger
        className={cn(
          'h-9 gap-2 text-sm ps-3 pe-2 whitespace-nowrap',
          VALUE_CONTROL_CLASS
        )}
        {...focus}
      >
        <SelectValue placeholder={t('common.advancedFilter.value')}>
          <TruncateText>{selected.label}</TruncateText>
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
  const focus = valueControlFocusProps(props.isFirstValueFocusTarget);
  const inputProps = {
    size: 'md' as const,
    className: VALUE_CONTROL_CLASS,
    ...focus
  };

  if (props.field?.type === 'enum') {
    const options = props.field.options ?? [];
    if (options.length === 0) {
      return null;
    }
    if (props.operator === 'isAnyOf' || props.operator === 'isNoneOf') {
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
          const next = event.target.value;
          props.onChange(next === '' ? '' : Number(next));
        }}
      />
    );
  }

  const inputType = props.field?.type === 'date' ? 'date' : 'text';

  return (
    <Input
      type={inputType}
      {...inputProps}
      {...(inputType === 'text'
        ? { placeholder: t('common.advancedFilter.value') }
        : {})}
      value={String(props.value ?? '')}
      onChange={(event) => props.onChange(event.target.value)}
    />
  );
}
