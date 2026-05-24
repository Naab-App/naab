import type {
  FilterFieldDefinition,
  FilterOperator,
  FilterRule
} from '@/@types/common/advanced-filters';
import { OPERATORS_BY_TYPE } from '@/@types/common/advanced-filters';

const NO_VALUE_OPS = new Set<FilterOperator>([
  'isEmpty',
  'isNotEmpty',
  'isTrue',
  'isFalse'
]);

const MULTI_VALUE_OPS = new Set<FilterOperator>(['isAnyOf', 'isNoneOf']);

export function isNoValueOperator(operator: FilterOperator): boolean {
  return NO_VALUE_OPS.has(operator);
}

function isMultiValueOperator(operator: FilterOperator): boolean {
  return MULTI_VALUE_OPS.has(operator);
}

function isEmptyRuleValue(value: FilterRule['value']): boolean {
  return value === '' || (Array.isArray(value) && value.length === 0);
}

export function getDefaultOperatorForField(
  fields: FilterFieldDefinition[],
  fieldId: string
): FilterOperator {
  const field = fields.find((f) => f.id === fieldId);
  if (!field) return 'contains';

  return OPERATORS_BY_TYPE[field.type][0]?.value ?? 'contains';
}

export function getDefaultValueForField(
  fields: FilterFieldDefinition[],
  fieldId: string,
  operator: FilterOperator
): FilterRule['value'] {
  if (isNoValueOperator(operator)) return '';

  const empty = isMultiValueOperator(operator) ? [] : '';
  const field = fields.find((f) => f.id === fieldId);
  const first =
    field?.type === 'enum' ? field.options?.[0]?.value : undefined;
  if (first === undefined) return empty;

  return isMultiValueOperator(operator) ? [first] : first;
}

function toMultiValue(
  value: FilterRule['value'],
  fallback: FilterRule['value']
): string[] {
  const fb = Array.isArray(fallback) ? fallback : [];
  if (Array.isArray(value)) return value.length > 0 ? value : fb;

  return value === '' ? fb : [String(value)];
}

function toSingleValue(
  value: FilterRule['value'],
  fallback: FilterRule['value']
): FilterRule['value'] {
  if (!Array.isArray(value)) {
    return isEmptyRuleValue(value) ? fallback : value;
  }

  return value.length > 0 ? value[0] : fallback;
}

export function getRuleValueForOperator(
  fields: FilterFieldDefinition[],
  rule: Pick<FilterRule, 'field' | 'operator' | 'value'>,
  nextOperator: FilterOperator
): FilterRule['value'] {
  const fallback = getDefaultValueForField(fields, rule.field, nextOperator);
  if (isNoValueOperator(nextOperator)) return '';

  const sameArity =
    isMultiValueOperator(rule.operator) ===
    isMultiValueOperator(nextOperator);
  if (sameArity) {
    return isEmptyRuleValue(rule.value) ? fallback : rule.value;
  }

  return isMultiValueOperator(nextOperator)
    ? toMultiValue(rule.value, fallback)
    : toSingleValue(rule.value, fallback);
}
