import { useCallback } from 'react';
import type {
  FilterOperator,
  FilterRule
} from '@/@types/common/advanced-filters';
import {
  MAX_NESTING_DEPTH,
  OPERATORS_BY_TYPE
} from '@/@types/common/advanced-filters';
import {
  CopyIcon,
  DotsThreeIcon,
  FolderSimpleIcon,
  TrashIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { FieldSelect } from './field-select';
import { FilterConnector } from './filter-connector';
import { OperatorSelect } from './operator-select';
import { ValueInput } from './value-input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/menu';
import type { UseAdvancedFiltersReturn } from '@/hooks/common/use-advanced-filters';
import {
  getDefaultOperatorForField,
  getDefaultValueForField,
  isMultiValueOperator,
  isNoValueOperator
} from '@/utils/common/advanced-filter-defaults';
import { cn } from '@/utils/common/cn';

interface FilterRuleRowProps {
  advancedFilters: UseAdvancedFiltersReturn;
  rule: FilterRule;
  parentGroupId: string;
  isFirst: boolean;
  isConnectorEditable: boolean;
  parentConnector: 'and' | 'or';
  depth: number;
  isFirstValueFocusTarget?: boolean;
}

export function FilterRuleRow(props: FilterRuleRowProps) {
  const { t } = useTranslation();
  const { advancedFilters, rule, parentGroupId } = props;
  const parentConnector = props.parentConnector;
  const isFirst = props.isFirst;
  const isConnectorEditable = props.isConnectorEditable;
  const field = advancedFilters.fields.find((item) => item.id === rule.field);
  const operators = field
    ? OPERATORS_BY_TYPE[field.type]
    : OPERATORS_BY_TYPE.string;
  const currentOperator = operators.find(
    (operator) => operator.value === rule.operator
  );

  const handleFieldChange = useCallback(
    (fieldId: string) => {
      const firstOperator = getDefaultOperatorForField(
        props.advancedFilters.fields,
        fieldId
      );

      props.advancedFilters.updateRule(rule.id, {
        field: fieldId,
        operator: firstOperator,
        value: getDefaultValueForField(
          props.advancedFilters.fields,
          fieldId,
          firstOperator
        )
      });
    },
    [props.advancedFilters, rule.id]
  );

  const handleOperatorChange = useCallback(
    (operator: string) => {
      const nextOperator = operator as FilterOperator;
      const isMultiSelect = isMultiValueOperator(nextOperator);
      const wasMultiSelect = isMultiValueOperator(rule.operator);
      const defaultValue = getDefaultValueForField(
        props.advancedFilters.fields,
        rule.field,
        nextOperator
      );

      let newValue: string | number | boolean | string[] = rule.value;
      if (isNoValueOperator(nextOperator)) {
        newValue = '';
      } else if (isMultiSelect && !wasMultiSelect) {
        if (Array.isArray(rule.value)) {
          newValue =
            rule.value.length > 0
              ? rule.value
              : Array.isArray(defaultValue)
                ? defaultValue
                : [];
        } else if (rule.value === '') {
          newValue = Array.isArray(defaultValue) ? defaultValue : [];
        } else {
          newValue = [String(rule.value)];
        }
      } else if (!isMultiSelect && wasMultiSelect) {
        newValue =
          Array.isArray(rule.value) && rule.value.length > 0
            ? rule.value[0]
            : defaultValue;
      } else if (
        rule.value === '' ||
        (Array.isArray(rule.value) && rule.value.length === 0)
      ) {
        newValue = defaultValue;
      }

      props.advancedFilters.updateRule(rule.id, {
        operator: nextOperator,
        value: newValue
      });
    },
    [props.advancedFilters, rule.field, rule.id, rule.operator, rule.value]
  );

  const handleValueChange = useCallback(
    (value: string | number | boolean | string[]) => {
      props.advancedFilters.updateRule(rule.id, { value });
    },
    [props.advancedFilters, rule.id]
  );

  const canTurnIntoGroup = props.depth < MAX_NESTING_DEPTH;

  return (
    <div className="flex items-center gap-2.5">
      <FilterConnector
        connector={parentConnector}
        isFirst={isFirst}
        isEditable={isConnectorEditable}
        onConnectorChange={(connector) =>
          advancedFilters.updateGroupConnector(parentGroupId, connector)
        }
      />
      <div className="flex flex-1 items-center gap-2 min-w-0">
        <FieldSelect
          fields={advancedFilters.fields}
          value={rule.field}
          onChange={handleFieldChange}
        />
        <OperatorSelect
          operators={operators}
          value={rule.operator}
          onChange={handleOperatorChange}
        />
        {!currentOperator?.noValue && (
          <ValueInput
            exclusiveOverlayKey={`advanced-filter-rule:${rule.id}`}
            field={field}
            operator={rule.operator}
            value={rule.value}
            onChange={handleValueChange}
            isFirstValueFocusTarget={props.isFirstValueFocusTarget}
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
              props.advancedFilters.removeItem(rule.id, parentGroupId)
            }
          >
            <TrashIcon className="size-4" />
            {t('common.advancedFilter.remove')}
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() =>
              props.advancedFilters.duplicateItem(rule.id, parentGroupId)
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
                  props.advancedFilters.turnIntoGroup(rule.id, parentGroupId)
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
