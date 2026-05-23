import type {
  FilterFieldDefinition,
  FilterGroup,
  FilterOperator,
  FilterRule
} from '@/@types/common/advanced-filters';
import { matchesDateRule } from '@naab/shared/listing';
import { isRuleValid } from '@/hooks/common/advanced-filters-tree';

const STRING_OPS: Partial<
  Record<FilterOperator, (cell: string, filter: string) => boolean>
> = {
  contains: (cell, filter) => cell.includes(filter),
  notContains: (cell, filter) => !cell.includes(filter),
  equals: (cell, filter) => cell === filter,
  notEquals: (cell, filter) => cell !== filter,
  startsWith: (cell, filter) => cell.startsWith(filter),
  endsWith: (cell, filter) => cell.endsWith(filter)
};

const NUMBER_OPS: Partial<
  Record<FilterOperator, (cell: number, filter: number) => boolean>
> = {
  equals: (cell, filter) => cell === filter,
  notEquals: (cell, filter) => cell !== filter,
  greaterThan: (cell, filter) => cell > filter,
  greaterThanOrEqual: (cell, filter) => cell >= filter,
  lessThan: (cell, filter) => cell < filter,
  lessThanOrEqual: (cell, filter) => cell <= filter
};

const BOOL_OPS: Partial<Record<FilterOperator, (cell: boolean) => boolean>> = {
  isTrue: (cell) => cell === true,
  isFalse: (cell) => cell === false
};

const DATE_OPERATOR_TO_BACKEND: Partial<Record<FilterOperator, string>> = {
  equals: 'eq',
  notEquals: 'neq',
  greaterThan: 'gt',
  greaterThanOrEqual: 'gte',
  lessThan: 'lt',
  lessThanOrEqual: 'lte',
  isEmpty: 'isEmpty',
  isNotEmpty: 'isNotEmpty'
};

function evaluateStringRule(
  cellValue: string,
  operator: FilterOperator,
  filterValue: string | number | boolean | string[]
): boolean {
  const evaluate = STRING_OPS[operator];

  return evaluate
    ? evaluate(cellValue.toLowerCase(), String(filterValue).toLowerCase())
    : true;
}

function evaluateNumberRule(
  cellValue: number,
  operator: FilterOperator,
  filterValue: string | number | boolean | string[]
): boolean {
  const filter = Number(filterValue);
  if (Number.isNaN(filter)) return true;
  const evaluate = NUMBER_OPS[operator];

  return evaluate ? evaluate(cellValue, filter) : true;
}

function evaluateBooleanRule(
  cellValue: boolean,
  operator: FilterOperator
): boolean {
  const evaluate = BOOL_OPS[operator];

  return evaluate ? evaluate(cellValue) : true;
}

function evaluateDateRule(
  cellValue: unknown,
  operator: FilterOperator,
  filterValue: string | number | boolean | string[]
): boolean {
  const backendOperator = DATE_OPERATOR_TO_BACKEND[operator];
  if (!backendOperator) return true;

  const cell =
    cellValue === null || cellValue === undefined ? '' : String(cellValue);

  return matchesDateRule(cell, backendOperator, filterValue);
}

function evaluateEnumRule(
  cellValue: string,
  operator: FilterOperator,
  filterValue: string | number | boolean | string[]
): boolean {
  switch (operator) {
    case 'is':
      return cellValue === String(filterValue);
    case 'isNot':
      return cellValue !== String(filterValue);
    case 'isAnyOf':
    case 'isNoneOf': {
      const values = Array.isArray(filterValue) ? filterValue : [filterValue];
      const matches = values.some((value) => String(value) === cellValue);

      return operator === 'isAnyOf' ? matches : !matches;
    }
    default:
      return true;
  }
}

function evaluateRule<TData>(
  row: TData,
  rule: FilterRule,
  fields: FilterFieldDefinition[]
): boolean {
  if (!isRuleValid(rule)) return true;
  const field = fields.find((candidate) => candidate.id === rule.field);
  if (!field) return true;

  const rawValue = (row as Record<string, unknown>)[rule.field];
  const { operator } = rule;

  if (operator === 'isEmpty') {
    return rawValue == null || rawValue === '' || rawValue === undefined;
  }
  if (operator === 'isNotEmpty') {
    return rawValue != null && rawValue !== '' && rawValue !== undefined;
  }

  switch (field.type) {
    case 'string':
      return evaluateStringRule(String(rawValue ?? ''), operator, rule.value);
    case 'date':
      return evaluateDateRule(rawValue, operator, rule.value);
    case 'number':
      return evaluateNumberRule(Number(rawValue ?? 0), operator, rule.value);
    case 'boolean':
      return evaluateBooleanRule(!!rawValue, operator);
    case 'enum':
      return evaluateEnumRule(String(rawValue ?? ''), operator, rule.value);
    default:
      return true;
  }
}

function evaluateGroup<TData>(
  row: TData,
  group: FilterGroup,
  fields: FilterFieldDefinition[]
): boolean {
  if (group.items.length === 0) return true;
  const evaluateItem = (item: FilterGroup['items'][number]) =>
    item.type === 'rule'
      ? evaluateRule(row, item, fields)
      : evaluateGroup(row, item, fields);

  return group.connector === 'and'
    ? group.items.every(evaluateItem)
    : group.items.some(evaluateItem);
}

export function filterDataByAppliedRoot<TData>(
  data: TData[],
  appliedRoot: FilterGroup,
  fields: FilterFieldDefinition[],
  isActive: boolean
): TData[] {
  if (!isActive || appliedRoot.items.length === 0) return data;

  return data.filter((row) => evaluateGroup(row, appliedRoot, fields));
}
