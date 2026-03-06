import type {
  FilterFieldDefinition,
  FilterOperator,
  FilterRule
} from '@/@types/common/advanced-filters';
import { OPERATORS_BY_TYPE } from '@/@types/common/advanced-filters';

const NO_VALUE_OPERATORS: FilterOperator[] = [
  'isEmpty',
  'isNotEmpty',
  'isTrue',
  'isFalse'
];

const MULTI_VALUE_OPERATORS: FilterOperator[] = ['isAnyOf', 'isNoneOf'];

export function isNoValueOperator(operator: FilterOperator): boolean {
  return NO_VALUE_OPERATORS.includes(operator);
}

export function isMultiValueOperator(operator: FilterOperator): boolean {
  return MULTI_VALUE_OPERATORS.includes(operator);
}

export function getDefaultOperatorForField(
  fields: FilterFieldDefinition[],
  fieldId: string
): FilterOperator {
  const field = fields.find((item) => item.id === fieldId);
  if (!field) return 'contains';

  const operators = OPERATORS_BY_TYPE[field.type];

  return operators[0]?.value ?? 'contains';
}

export function getDefaultValueForField(
  fields: FilterFieldDefinition[],
  fieldId: string,
  operator: FilterOperator
): FilterRule['value'] {
  if (isNoValueOperator(operator)) {
    return '';
  }

  const field = fields.find((item) => item.id === fieldId);
  if (!field) {
    return isMultiValueOperator(operator) ? [] : '';
  }

  if (field.type === 'enum') {
    const firstOptionValue = field.options?.[0]?.value;

    if (isMultiValueOperator(operator)) {
      return firstOptionValue === undefined ? [] : [firstOptionValue];
    }

    return firstOptionValue ?? '';
  }

  return isMultiValueOperator(operator) ? [] : '';
}
