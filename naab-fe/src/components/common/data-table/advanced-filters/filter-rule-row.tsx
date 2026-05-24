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
import { TruncateText } from '@/components/common/truncate-text';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/menu';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import {
  getDefaultOperatorForField,
  getDefaultValueForField,
  getRuleValueForOperator,
  isNoValueOperator
} from '@/utils/common/advanced-filter-defaults';
import { cn } from '@/utils/common/cn';

interface FilterRuleRowProps {
  advancedFilters: AdvancedFiltersResultHook;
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
  const field = props.advancedFilters.fields.find(
    (item) => item.id === props.rule.field
  );
  const operators = field
    ? OPERATORS_BY_TYPE[field.type]
    : OPERATORS_BY_TYPE.string;
  const showValue = !isNoValueOperator(props.rule.operator);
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
          onChange={(fieldId) => {
            const operator = getDefaultOperatorForField(
              props.advancedFilters.fields,
              fieldId
            );
            props.advancedFilters.updateRule(props.rule.id, {
              field: fieldId,
              operator,
              value: getDefaultValueForField(
                props.advancedFilters.fields,
                fieldId,
                operator
              )
            });
          }}
        />
        <OperatorSelect
          operators={operators}
          value={props.rule.operator}
          onChange={(operator) => {
            const nextOperator = operator as FilterOperator;
            props.advancedFilters.updateRule(props.rule.id, {
              operator: nextOperator,
              value: getRuleValueForOperator(
                props.advancedFilters.fields,
                props.rule,
                nextOperator
              )
            });
          }}
        />
        {showValue && (
          <ValueInput
            exclusiveOverlayKey={`advanced-filter-rule:${props.rule.id}`}
            field={field}
            operator={props.rule.operator}
            value={props.rule.value}
            onChange={(value) =>
              props.advancedFilters.updateRule(props.rule.id, { value })
            }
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
              props.advancedFilters.removeItem(
                props.rule.id,
                props.parentGroupId
              )
            }
          >
            <TrashIcon className="size-4" />
            <TruncateText>{t('common.advancedFilter.remove')}</TruncateText>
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
            <TruncateText>{t('common.advancedFilter.duplicate')}</TruncateText>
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
                <TruncateText>
                  {t('common.advancedFilter.turnIntoGroup')}
                </TruncateText>
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
