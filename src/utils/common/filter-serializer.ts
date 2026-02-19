import type {
  FilterGroup,
  FilterOperator,
  FilterRule
} from '@/@types/common/advanced-filters';

interface BackendFilterRule {
  kind: 'rule';
  field: string;
  operator: string;
  value?: unknown;
}

interface BackendFilterGroup {
  kind: 'group';
  op: 'and' | 'or';
  children: (BackendFilterRule | BackendFilterGroup)[];
}

type BackendFilterNode = BackendFilterRule | BackendFilterGroup;

const OPERATOR_MAP: Record<
  FilterOperator,
  { op: string; transform?: (v: FilterRule['value']) => unknown }
> = {
  contains: { op: 'contains' },
  notContains: { op: 'notContains' },
  equals: { op: 'eq' },
  notEquals: { op: 'neq' },
  startsWith: { op: 'startsWith' },
  endsWith: { op: 'endsWith' },
  isEmpty: { op: 'isEmpty' },
  isNotEmpty: { op: 'isNotEmpty' },
  greaterThan: { op: 'gt' },
  greaterThanOrEqual: { op: 'gte' },
  lessThan: { op: 'lt' },
  lessThanOrEqual: { op: 'lte' },
  isTrue: { op: 'eq', transform: () => true },
  isFalse: { op: 'eq', transform: () => false },
  is: { op: 'eq' },
  isNot: { op: 'neq' },
  isAnyOf: { op: 'in' },
  isNoneOf: { op: 'notIn' }
};

const NO_VALUE_OPERATORS = new Set(['isEmpty', 'isNotEmpty']);

function isRuleComplete(rule: FilterRule): boolean {
  if (!rule.field || !rule.operator) return false;
  const mapping = OPERATOR_MAP[rule.operator];
  if (!mapping) return false;
  if (NO_VALUE_OPERATORS.has(mapping.op) || mapping.transform) return true;
  if (Array.isArray(rule.value)) return rule.value.length > 0;
  if (typeof rule.value === 'string') return rule.value.trim().length > 0;
  if (typeof rule.value === 'number') return true;
  if (typeof rule.value === 'boolean') return true;

  return false;
}

function serializeRule(rule: FilterRule): BackendFilterRule | null {
  if (!isRuleComplete(rule)) return null;
  const mapping = OPERATOR_MAP[rule.operator];
  if (!mapping) return null;

  const value = mapping.transform ? mapping.transform(rule.value) : rule.value;
  const node: BackendFilterRule = {
    kind: 'rule',
    field: rule.field,
    operator: mapping.op
  };

  if (!NO_VALUE_OPERATORS.has(mapping.op) && value !== undefined) {
    node.value = value;
  }

  return node;
}

function serializeGroup(group: FilterGroup): BackendFilterGroup | null {
  const children: BackendFilterNode[] = [];

  for (const item of group.items) {
    const serialized =
      item.type === 'rule'
        ? serializeRule(item)
        : serializeGroup(item as FilterGroup);
    if (serialized) {
      children.push(serialized);
    }
  }

  if (children.length === 0) return null;

  return {
    kind: 'group',
    op: group.connector,
    children
  };
}

export function serializeFilterForBackend(
  group: FilterGroup
): string | undefined {
  if (group.items.length === 0) return undefined;
  const serialized = serializeGroup(group);
  if (!serialized) return undefined;

  return JSON.stringify(serialized);
}
