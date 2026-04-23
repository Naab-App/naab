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

function isEmptyRuleValue(value: FilterRule['value']): boolean {
  return value === '' || (Array.isArray(value) && value.length === 0);
}

function toMultiValue(
  value: FilterRule['value'],
  fallbackValue: FilterRule['value']
): string[] {
  if (Array.isArray(value)) {
    return value.length > 0
      ? value
      : Array.isArray(fallbackValue)
        ? fallbackValue
        : [];
  }

  if (value === '') {
    return Array.isArray(fallbackValue) ? fallbackValue : [];
  }

  return [String(value)];
}

function toSingleValue(
  value: FilterRule['value'],
  fallbackValue: FilterRule['value']
): FilterRule['value'] {
  if (!Array.isArray(value)) {
    return isEmptyRuleValue(value) ? fallbackValue : value;
  }

  return value.length > 0 ? value[0] : fallbackValue;
}

export function getRuleValueForOperator(
  fields: FilterFieldDefinition[],
  rule: Pick<FilterRule, 'field' | 'operator' | 'value'>,
  nextOperator: FilterOperator
): FilterRule['value'] {
  const fallbackValue = getDefaultValueForField(
    fields,
    rule.field,
    nextOperator
  );

  if (isNoValueOperator(nextOperator)) {
    return '';
  }

  const wasMultiValue = isMultiValueOperator(rule.operator);
  const isNextMultiValue = isMultiValueOperator(nextOperator);

  if (wasMultiValue === isNextMultiValue) {
    return isEmptyRuleValue(rule.value) ? fallbackValue : rule.value;
  }

  return isNextMultiValue
    ? toMultiValue(rule.value, fallbackValue)
    : toSingleValue(rule.value, fallbackValue);
}
