import type {
  FilterGroup,
  FilterOperator,
  FilterRule
} from '@/@types/common/advanced-filters';
import {
  type BackendFilterGroup,
  type BackendFilterNode,
  type BackendFilterRule,
  parseFilterNode
} from '@naab/shared/listing';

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

function ruleValueComplete(
  rule: FilterRule,
  mapping: (typeof OPERATOR_MAP)[FilterOperator]
): boolean {
  if (
    mapping.op === 'isEmpty' ||
    mapping.op === 'isNotEmpty' ||
    mapping.transform
  ) {
    return true;
  }
  const { value } = rule;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'string') return value.trim().length > 0;

  return typeof value === 'number' || typeof value === 'boolean';
}

function serializeRule(rule: FilterRule): BackendFilterRule | null {
  const mapping =
    rule.field && rule.operator ? OPERATOR_MAP[rule.operator] : undefined;
  if (!mapping || !ruleValueComplete(rule, mapping)) return null;

  const value = mapping.transform ? mapping.transform(rule.value) : rule.value;
  const node: BackendFilterRule = {
    kind: 'rule',
    field: rule.field,
    operator: mapping.op
  };
  if (
    mapping.op !== 'isEmpty' &&
    mapping.op !== 'isNotEmpty' &&
    value !== undefined
  ) {
    node.value = value;
  }

  return node;
}

function serializeGroup(group: FilterGroup): BackendFilterGroup | null {
  const children = group.items
    .map((item) =>
      item.type === 'rule' ? serializeRule(item) : serializeGroup(item)
    )
    .filter((node): node is BackendFilterNode => node !== null);

  if (children.length === 0) return null;

  return { kind: 'group', op: group.connector, children };
}

export function serializeFilterForBackend(
  group: FilterGroup
): string | undefined {
  if (!group.items.length) return undefined;
  const serialized = serializeGroup(group);

  return serialized ? JSON.stringify(serialized) : undefined;
}

export function serializeBackendRuleFilter(input: {
  field: string;
  operator: string;
  value?: unknown;
}): string {
  const rule: BackendFilterRule = {
    kind: 'rule',
    field: input.field,
    operator: input.operator
  };
  if (input.value !== undefined) {
    rule.value = input.value;
  }

  return JSON.stringify({
    kind: 'group',
    op: 'and',
    children: [rule]
  } satisfies BackendFilterGroup);
}

export function combineSerializedBackendFilters(
  filters: Array<string | undefined>,
  connector: BackendFilterGroup['op'] = 'and'
): string | undefined {
  const nodes = filters
    .map((filter) => parseFilterNode(filter))
    .filter((node): node is BackendFilterNode => node !== null);

  if (nodes.length === 0) return undefined;
  if (nodes.length === 1) return JSON.stringify(nodes[0]);

  return JSON.stringify({
    kind: 'group',
    op: connector,
    children: nodes
  } satisfies BackendFilterGroup);
}
