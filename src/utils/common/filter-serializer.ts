import type {
  FilterGroup,
  FilterOperator,
  FilterRule
} from '@/@types/common/advanced-filters';

export interface BackendFilterRule {
  kind: 'rule';
  field: string;
  operator: string;
  value?: unknown;
}

export interface BackendFilterGroup {
  kind: 'group';
  op: 'and' | 'or';
  children: (BackendFilterRule | BackendFilterGroup)[];
}

export type BackendFilterNode = BackendFilterRule | BackendFilterGroup;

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

function parseSerializedBackendFilter(
  filter: string | undefined
): BackendFilterNode | null {
  if (!filter) {
    return null;
  }

  try {
    return JSON.parse(filter) as BackendFilterNode;
  } catch {
    return null;
  }
}

export function serializeBackendRuleFilter(input: {
  field: string;
  operator: string;
  value?: unknown;
}): string {
  return JSON.stringify({
    kind: 'group',
    op: 'and',
    children: [
      {
        kind: 'rule',
        field: input.field,
        operator: input.operator,
        ...(typeof input.value === 'undefined' ? {} : { value: input.value })
      }
    ]
  } satisfies BackendFilterGroup);
}

export function combineSerializedBackendFilters(
  filters: Array<string | undefined>,
  connector: BackendFilterGroup['op'] = 'and'
): string | undefined {
  const nodes = filters
    .map((filter) => parseSerializedBackendFilter(filter))
    .filter((node): node is BackendFilterNode => node !== null);

  if (nodes.length === 0) {
    return undefined;
  }

  if (nodes.length === 1) {
    return JSON.stringify(nodes[0]);
  }

  return JSON.stringify({
    kind: 'group',
    op: connector,
    children: nodes
  } satisfies BackendFilterGroup);
}
