import { useCallback, useMemo, useRef, useState } from 'react';

import {
  CopyIcon,
  DotsThreeIcon,
  FolderSimpleIcon,
  HashIcon,
  ListBulletsIcon,
  TextAaIcon,
  ToggleLeftIcon,
  TrashIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import type {
  FilterFieldDefinition,
  FilterOperator,
  FilterRule
} from '@/@types/common/advanced-filters';
import {
  MAX_NESTING_DEPTH,
  OPERATORS_BY_TYPE
} from '@/@types/common/advanced-filters';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/menu';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import type { UseAdvancedFiltersReturn } from '@/hooks/common/use-advanced-filters';
import { cn } from '@/utils/common';

import { FilterConnector } from './filter-connector';

interface FilterRuleRowProps {
  advancedFilters: UseAdvancedFiltersReturn;
  rule: FilterRule;
  parentGroupId: string;
  isFirst: boolean;
  isConnectorEditable: boolean;
  parentConnector: 'and' | 'or';
  depth: number;
}

const FIELD_TRIGGER_WIDTH_CLASS = 'w-44 min-w-44 max-w-44';
const OPERATOR_TRIGGER_WIDTH_CLASS = 'w-28 min-w-28 max-w-28';
const VALUE_CONTROL_WIDTH_CLASS = 'flex-1 min-w-36';

function getFieldTypeIcon(type: string): React.ElementType {
  switch (type) {
    case 'string':
      return TextAaIcon;
    case 'number':
      return HashIcon;
    case 'boolean':
      return ToggleLeftIcon;
    case 'enum':
      return ListBulletsIcon;
    default:
      return TextAaIcon;
  }
}

export function FilterRuleRow(props: FilterRuleRowProps) {
  const { t } = useTranslation();
  const field = props.advancedFilters.fields.find(
    (f) => f.id === props.rule.field
  );
  const operators = field
    ? OPERATORS_BY_TYPE[field.type]
    : OPERATORS_BY_TYPE.string;
  const currentOperator = operators.find(
    (op) => op.value === props.rule.operator
  );

  const handleFieldChange = useCallback(
    (fieldId: string) => {
      const newField = props.advancedFilters.fields.find(
        (f) => f.id === fieldId
      );
      const newOperators = newField
        ? OPERATORS_BY_TYPE[newField.type]
        : OPERATORS_BY_TYPE.string;
      const firstOperator = newOperators[0]?.value ?? 'contains';
      props.advancedFilters.updateRule(props.rule.id, {
        field: fieldId,
        operator: firstOperator,
        value: ''
      });
    },
    [props.advancedFilters, props.rule.id]
  );

  const handleOperatorChange = useCallback(
    (operator: string) => {
      const noValueOps = ['isEmpty', 'isNotEmpty', 'isTrue', 'isFalse'];
      const isMultiSelect = operator === 'isAnyOf' || operator === 'isNoneOf';
      const wasMultiSelect =
        props.rule.operator === 'isAnyOf' || props.rule.operator === 'isNoneOf';

      let newValue: string | number | boolean | string[] = props.rule.value;
      if (noValueOps.includes(operator)) {
        newValue = '';
      } else if (isMultiSelect && !wasMultiSelect) {
        newValue = [];
      } else if (!isMultiSelect && wasMultiSelect) {
        newValue = '';
      }

      props.advancedFilters.updateRule(props.rule.id, {
        operator: operator as FilterOperator,
        value: newValue
      });
    },
    [
      props.advancedFilters,
      props.rule.id,
      props.rule.operator,
      props.rule.value
    ]
  );

  const handleValueChange = useCallback(
    (value: string | number | boolean | string[]) => {
      props.advancedFilters.updateRule(props.rule.id, { value });
    },
    [props.advancedFilters, props.rule.id]
  );

  const canTurnIntoGroup = props.depth < MAX_NESTING_DEPTH;

  return (
    <div className="flex items-center gap-2.5">
      <FilterConnector
        connector={props.parentConnector}
        isFirst={props.isFirst}
        isEditable={props.isConnectorEditable}
        onConnectorChange={(connector) =>
          props.advancedFilters.updateGroupConnector(
            props.parentGroupId,
            connector
          )
        }
      />
      <div className="flex flex-1 items-center gap-2 min-w-0">
        <FieldSelect
          fields={props.advancedFilters.fields}
          value={props.rule.field}
          onChange={handleFieldChange}
        />
        <OperatorSelect
          operators={operators}
          value={props.rule.operator}
          onChange={handleOperatorChange}
        />
        {!currentOperator?.noValue && (
          <ValueInput
            field={field}
            operator={props.rule.operator}
            value={props.rule.value}
            onChange={handleValueChange}
          />
        )}
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger
          className={cn(
            'flex items-center justify-center size-8 rounded-md shrink-0',
            'text-text-tertiary hover:text-text-primary hover:bg-background-elevated transition-colors'
          )}
        >
          <DotsThreeIcon weight="bold" className="size-4.5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem
            className="text-error"
            onClick={() =>
              props.advancedFilters.removeItem(
                props.rule.id,
                props.parentGroupId
              )
            }
          >
            <TrashIcon className="size-4" />
            {t('common.advancedFilter.remove')}
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() =>
              props.advancedFilters.duplicateItem(
                props.rule.id,
                props.parentGroupId
              )
            }
          >
            <CopyIcon className="size-4" />
            {t('common.advancedFilter.duplicate')}
          </DropdownMenuItem>
          {canTurnIntoGroup && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() =>
                  props.advancedFilters.turnIntoGroup(
                    props.rule.id,
                    props.parentGroupId
                  )
                }
              >
                <FolderSimpleIcon className="size-4" />
                {t('common.advancedFilter.turnIntoGroup')}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

interface FieldSelectProps {
  fields: FilterFieldDefinition[];
  value: string;
  onChange: (value: string) => void;
}

function FieldSelect(props: FieldSelectProps) {
  const selectedField = props.fields.find((f) => f.id === props.value);
  const SelectedIcon = selectedField?.icon
    ? selectedField.icon
    : selectedField
      ? getFieldTypeIcon(selectedField.type)
      : TextAaIcon;

  return (
    <Select value={props.value} onValueChange={props.onChange}>
      <SelectTrigger
        className={cn(
          'h-9 gap-2 text-sm px-3 whitespace-nowrap',
          FIELD_TRIGGER_WIDTH_CLASS
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          <SelectedIcon className="size-4 shrink-0 text-text-tertiary" />
          <span className="min-w-0 truncate whitespace-nowrap">
            {selectedField?.label ?? ''}
          </span>
        </span>
      </SelectTrigger>
      <SelectContent>
        {props.fields.map((field) => {
          const Icon = field.icon ?? getFieldTypeIcon(field.type);
          return (
            <SelectItem key={field.id} value={field.id}>
              <div className="flex items-center gap-2">
                <Icon className="size-4 text-text-tertiary shrink-0" />
                <span>{field.label}</span>
              </div>
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
}

interface OperatorSelectProps {
  operators: { value: FilterOperator; labelKey: string; noValue?: boolean }[];
  value: string;
  onChange: (value: string) => void;
}

function OperatorSelect(props: OperatorSelectProps) {
  const { t } = useTranslation();

  return (
    <Select value={props.value} onValueChange={props.onChange}>
      <SelectTrigger
        className={cn(
          'h-9 gap-2 text-sm px-3 whitespace-nowrap',
          OPERATOR_TRIGGER_WIDTH_CLASS
        )}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {props.operators.map((op) => (
          <SelectItem key={op.value} value={op.value}>
            {t(op.labelKey)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

interface ValueInputProps {
  field: FilterFieldDefinition | undefined;
  operator: FilterOperator;
  value: string | number | boolean | string[];
  onChange: (value: string | number | boolean | string[]) => void;
}

function ValueInput(props: ValueInputProps) {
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
    return (
      <Select value={String(props.value)} onValueChange={props.onChange}>
        <SelectTrigger
          className={cn(
            'h-9 gap-2 text-sm px-3 whitespace-nowrap',
            VALUE_CONTROL_WIDTH_CLASS
          )}
        >
          <SelectValue placeholder={t('common.advancedFilter.value')} />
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
        size="lg"
        className={cn('h-9 text-sm', VALUE_CONTROL_WIDTH_CLASS)}
        placeholder={t('common.advancedFilter.value')}
        value={props.value === '' ? '' : String(props.value)}
        onChange={(e) => {
          const val = e.target.value;
          props.onChange(val === '' ? '' : Number(val));
        }}
      />
    );
  }

  return (
    <Input
      type="text"
      size="lg"
      className={cn('h-9 text-sm', VALUE_CONTROL_WIDTH_CLASS)}
      placeholder={t('common.advancedFilter.value')}
      value={String(props.value ?? '')}
      onChange={(e) => props.onChange(e.target.value)}
    />
  );
}

interface MultiSelectValueProps {
  options: { label: string; value: string }[];
  value: string[];
  onChange: (value: string[]) => void;
}

function MultiSelectValue(props: MultiSelectValueProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const selectedLabels = useMemo(
    () =>
      props.value
        .map((v) => props.options.find((o) => o.value === v)?.label)
        .filter(Boolean),
    [props.value, props.options]
  );

  const handleToggle = useCallback(
    (optionValue: string) => {
      const newValue = props.value.includes(optionValue)
        ? props.value.filter((v) => v !== optionValue)
        : [...props.value, optionValue];
      props.onChange(newValue);
    },
    [props.value, props.onChange, props]
  );

  const displayText =
    selectedLabels.length > 0
      ? selectedLabels.join(', ')
      : t('common.advancedFilter.value');

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          ref={triggerRef}
          className={cn(
            'flex items-center h-9 px-3 text-sm rounded-lg border border-border-default whitespace-nowrap',
            'bg-background-base hover:border-border-dark transition-colors cursor-pointer truncate',
            VALUE_CONTROL_WIDTH_CLASS,
            selectedLabels.length === 0 && 'text-text-tertiary'
          )}
        >
          <span className="truncate">{displayText}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-56 p-1.5">
        <div className="flex flex-col gap-0.5">
          {props.options.map((option) => (
            <button
              key={option.value}
              className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm hover:bg-background-elevated transition-colors cursor-pointer text-start"
              onClick={() => handleToggle(option.value)}
            >
              <Checkbox
                checked={props.value.includes(option.value)}
                className="pointer-events-none"
              />
              <span className="text-text-primary truncate">{option.label}</span>
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
