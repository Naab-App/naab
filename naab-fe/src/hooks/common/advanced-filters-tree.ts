import type {
  FilterConnector,
  FilterFieldDefinition,
  FilterGroup,
  FilterItem,
  FilterRule
} from '@/@types/common/advanced-filters';
import {
  getDefaultOperatorForField,
  getDefaultValueForField,
  isNoValueOperator
} from '@/utils/common/advanced-filter-defaults';
import { createClientId } from '@/utils/common/client-id';

interface FilterTransforms {
  group?: (group: FilterGroup) => FilterGroup;
  rule?: (rule: FilterRule) => FilterRule;
}

export function createEmptyRule(fields: FilterFieldDefinition[]): FilterRule {
  const fieldId = fields[0]?.id ?? '';
  const operator = getDefaultOperatorForField(fields, fieldId);

  return {
    id: createClientId(),
    type: 'rule',
    field: fieldId,
    operator,
    value: getDefaultValueForField(fields, fieldId, operator)
  };
}

export function createEmptyGroup(fields: FilterFieldDefinition[]): FilterGroup {
  return {
    id: createClientId(),
    type: 'group',
    connector: 'and',
    items: [createEmptyRule(fields)]
  };
}

export function createRootGroup(): FilterGroup {
  return { id: 'root', type: 'group', connector: 'and', items: [] };
}

export function cloneRootGroup(group: FilterGroup): FilterGroup {
  return { ...group, items: [...group.items] };
}

function deepCloneItem(item: FilterItem): FilterItem {
  if (item.type === 'rule') {
    return {
      ...item,
      id: createClientId(),
      value: Array.isArray(item.value) ? [...item.value] : item.value
    };
  }

  return {
    ...item,
    id: createClientId(),
    items: item.items.map(deepCloneItem)
  };
}

function mapFilterItem(
  item: FilterItem,
  transforms: FilterTransforms
): FilterItem {
  if (item.type === 'group') {
    const nextGroup: FilterGroup = {
      ...item,
      items: item.items.map((child) => mapFilterItem(child, transforms))
    };

    return transforms.group ? transforms.group(nextGroup) : nextGroup;
  }

  return transforms.rule ? transforms.rule(item) : item;
}

export function updateGroup(
  group: FilterGroup,
  targetGroupId: string,
  updater: (group: FilterGroup) => FilterGroup
): FilterGroup {
  return mapFilterItem(group, {
    group: (current) =>
      current.id === targetGroupId ? updater(current) : current
  }) as FilterGroup;
}

export function updateRuleInGroup(
  group: FilterGroup,
  ruleId: string,
  updates: Partial<FilterRule>
): FilterGroup {
  return mapFilterItem(group, {
    rule: (rule) => (rule.id === ruleId ? { ...rule, ...updates } : rule)
  }) as FilterGroup;
}

export function duplicateItemInGroup(
  group: FilterGroup,
  itemId: string
): FilterGroup {
  const index = group.items.findIndex((item) => item.id === itemId);
  if (index === -1) return group;
  const items = [...group.items];
  items.splice(index + 1, 0, deepCloneItem(group.items[index]));

  return { ...group, items };
}

export function turnRuleIntoGroup(
  group: FilterGroup,
  ruleId: string
): FilterGroup {
  const index = group.items.findIndex(
    (item) => item.id === ruleId && item.type === 'rule'
  );
  if (index === -1) return group;
  const items = [...group.items];
  items[index] = {
    id: createClientId(),
    type: 'group',
    connector: 'and',
    items: [group.items[index] as FilterRule]
  };

  return { ...group, items };
}

function forEachRule(
  group: FilterGroup,
  visitor: (rule: FilterRule) => void
): void {
  for (const item of group.items) {
    if (item.type === 'rule') visitor(item);
    else forEachRule(item, visitor);
  }
}

export function isRuleValid(rule: FilterRule): boolean {
  if (!rule.field || !rule.operator) return false;
  if (isNoValueOperator(rule.operator)) return true;
  const value = rule.value;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'string') return value.trim().length > 0;
  if (typeof value === 'number' || typeof value === 'boolean') return true;

  return false;
}

export function countRulesInGroup(group: FilterGroup): number {
  let count = 0;
  forEachRule(group, (rule) => {
    if (isRuleValid(rule)) count += 1;
  });

  return count;
}

export function updateGroupConnector(
  group: FilterGroup,
  groupId: string,
  connector: FilterConnector
): FilterGroup {
  return updateGroup(group, groupId, (current) => ({ ...current, connector }));
}
