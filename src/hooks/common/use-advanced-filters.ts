import { useCallback, useMemo, useState } from 'react';
import type {
  FilterConnector,
  FilterFieldDefinition,
  FilterGroup,
  FilterItem,
  FilterOperator,
  FilterRule
} from '@/@types/common/advanced-filters';
import { OPERATORS_BY_TYPE } from '@/@types/common/advanced-filters';

interface UseAdvancedFiltersOptions {
  fields: FilterFieldDefinition[];
}

const NO_VALUE_OPERATORS: FilterOperator[] = [
  'isEmpty',
  'isNotEmpty',
  'isTrue',
  'isFalse'
];

function createId(): string {
  return crypto.randomUUID();
}

function getDefaultOperator(
  fields: FilterFieldDefinition[],
  fieldId: string
): FilterOperator {
  const field = fields.find((f) => f.id === fieldId);
  if (!field) return 'contains';
  const operators = OPERATORS_BY_TYPE[field.type];

  return operators[0]?.value ?? 'contains';
}

function createEmptyRule(fields: FilterFieldDefinition[]): FilterRule {
  const firstField = fields[0];
  const fieldId = firstField?.id ?? '';

  return {
    id: createId(),
    type: 'rule',
    field: fieldId,
    operator: getDefaultOperator(fields, fieldId),
    value: ''
  };
}

function createEmptyGroup(fields: FilterFieldDefinition[]): FilterGroup {
  return {
    id: createId(),
    type: 'group',
    connector: 'and',
    items: [createEmptyRule(fields)]
  };
}

function createRootGroup(): FilterGroup {
  return {
    id: 'root',
    type: 'group',
    connector: 'and',
    items: []
  };
}

function deepCloneItem(item: FilterItem): FilterItem {
  if (item.type === 'rule') {
    return {
      ...item,
      id: createId(),
      value: Array.isArray(item.value) ? [...item.value] : item.value
    };
  }

  return {
    ...item,
    id: createId(),
    items: item.items.map(deepCloneItem)
  };
}

function findAndUpdateInGroup(
  group: FilterGroup,
  targetGroupId: string,
  updater: (items: FilterItem[]) => FilterItem[]
): FilterGroup {
  if (group.id === targetGroupId) {
    return { ...group, items: updater(group.items) };
  }

  return {
    ...group,
    items: group.items.map((item) => {
      if (item.type === 'group') {
        return findAndUpdateInGroup(item, targetGroupId, updater);
      }

      return item;
    })
  };
}

function updateRuleInGroup(
  group: FilterGroup,
  ruleId: string,
  updates: Partial<FilterRule>
): FilterGroup {
  return {
    ...group,
    items: group.items.map((item) => {
      if (item.type === 'rule' && item.id === ruleId) {
        return { ...item, ...updates };
      }
      if (item.type === 'group') {
        return updateRuleInGroup(item, ruleId, updates);
      }

      return item;
    })
  };
}

function updateGroupConnectorInTree(
  group: FilterGroup,
  groupId: string,
  connector: FilterConnector
): FilterGroup {
  if (group.id === groupId) {
    return { ...group, connector };
  }

  return {
    ...group,
    items: group.items.map((item) => {
      if (item.type === 'group') {
        return updateGroupConnectorInTree(item, groupId, connector);
      }

      return item;
    })
  };
}

function countRulesInGroup(group: FilterGroup): number {
  let count = 0;
  for (const item of group.items) {
    if (item.type === 'rule') {
      if (item.field && item.operator) {
        count++;
      }
    } else {
      count += countRulesInGroup(item);
    }
  }

  return count;
}

function isRuleValid(rule: FilterRule): boolean {
  if (!rule.field || !rule.operator) return false;
  if (NO_VALUE_OPERATORS.includes(rule.operator)) return true;
  if (Array.isArray(rule.value)) return rule.value.length > 0;
  if (typeof rule.value === 'string') return rule.value.trim().length > 0;
  if (typeof rule.value === 'number') return true;
  if (typeof rule.value === 'boolean') return true;

  return false;
}

function evaluateRule<TData>(
  row: TData,
  rule: FilterRule,
  fields: FilterFieldDefinition[]
): boolean {
  if (!isRuleValid(rule)) return true;
  const field = fields.find((f) => f.id === rule.field);
  if (!field) return true;

  const rawValue = (row as Record<string, unknown>)[rule.field];
  const operator = rule.operator;

  if (operator === 'isEmpty') {
    return rawValue == null || rawValue === '' || rawValue === undefined;
  }
  if (operator === 'isNotEmpty') {
    return rawValue != null && rawValue !== '' && rawValue !== undefined;
  }

  switch (field.type) {
    case 'string':
      return evaluateStringRule(String(rawValue ?? ''), operator, rule.value);
    case 'number':
      return evaluateNumberRule(Number(rawValue ?? 0), operator, rule.value);
    case 'boolean':
      return evaluateBooleanRule(Boolean(rawValue), operator);
    case 'enum':
      return evaluateEnumRule(String(rawValue ?? ''), operator, rule.value);
    default:
      return true;
  }
}

function evaluateStringRule(
  cellValue: string,
  operator: FilterOperator,
  filterValue: string | number | boolean | string[]
): boolean {
  const cell = cellValue.toLowerCase();
  const filter = String(filterValue).toLowerCase();

  switch (operator) {
    case 'contains':
      return cell.includes(filter);
    case 'notContains':
      return !cell.includes(filter);
    case 'equals':
      return cell === filter;
    case 'notEquals':
      return cell !== filter;
    case 'startsWith':
      return cell.startsWith(filter);
    case 'endsWith':
      return cell.endsWith(filter);
    default:
      return true;
  }
}

function evaluateNumberRule(
  cellValue: number,
  operator: FilterOperator,
  filterValue: string | number | boolean | string[]
): boolean {
  const filter = Number(filterValue);
  if (Number.isNaN(filter)) return true;

  switch (operator) {
    case 'equals':
      return cellValue === filter;
    case 'notEquals':
      return cellValue !== filter;
    case 'greaterThan':
      return cellValue > filter;
    case 'greaterThanOrEqual':
      return cellValue >= filter;
    case 'lessThan':
      return cellValue < filter;
    case 'lessThanOrEqual':
      return cellValue <= filter;
    default:
      return true;
  }
}

function evaluateBooleanRule(
  cellValue: boolean,
  operator: FilterOperator
): boolean {
  switch (operator) {
    case 'isTrue':
      return cellValue === true;
    case 'isFalse':
      return cellValue === false;
    default:
      return true;
  }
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
    case 'isAnyOf': {
      const values = Array.isArray(filterValue) ? filterValue : [filterValue];

      return values.some((v) => String(v) === cellValue);
    }
    case 'isNoneOf': {
      const values = Array.isArray(filterValue) ? filterValue : [filterValue];

      return !values.some((v) => String(v) === cellValue);
    }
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

  if (group.connector === 'and') {
    return group.items.every((item) => {
      if (item.type === 'rule') {
        return evaluateRule(row, item, fields);
      }

      return evaluateGroup(row, item, fields);
    });
  }

  return group.items.some((item) => {
    if (item.type === 'rule') {
      return evaluateRule(row, item, fields);
    }

    return evaluateGroup(row, item, fields);
  });
}

export type UseAdvancedFiltersReturn = ReturnType<typeof useAdvancedFilters>;

export function useAdvancedFilters(options: UseAdvancedFiltersOptions) {
  const [draftRoot, setDraftRoot] = useState<FilterGroup>(createRootGroup);
  const [appliedRoot, setAppliedRoot] = useState<FilterGroup>(createRootGroup);
  const [isActive, setIsActive] = useState(false);

  const activeRuleCount = useMemo(
    () => countRulesInGroup(appliedRoot),
    [appliedRoot]
  );
  const hasPendingChanges = useMemo(
    () => JSON.stringify(draftRoot) !== JSON.stringify(appliedRoot),
    [draftRoot, appliedRoot]
  );

  const initialize = useCallback(() => {
    setDraftRoot((prev) => {
      if (prev.items.length > 0) {
        return prev;
      }

      return {
        id: 'root',
        type: 'group',
        connector: 'and',
        items: [createEmptyRule(options.fields)]
      };
    });
  }, [options.fields]);

  const addRule = useCallback(
    (groupId: string) => {
      setDraftRoot((prev) =>
        findAndUpdateInGroup(prev, groupId, (items) => [
          ...items,
          createEmptyRule(options.fields)
        ])
      );
    },
    [options.fields]
  );

  const addGroup = useCallback(
    (parentGroupId: string) => {
      setDraftRoot((prev) =>
        findAndUpdateInGroup(prev, parentGroupId, (items) => [
          ...items,
          createEmptyGroup(options.fields)
        ])
      );
    },
    [options.fields]
  );

  const removeItem = useCallback((itemId: string, parentGroupId: string) => {
    setDraftRoot((prev) =>
      findAndUpdateInGroup(prev, parentGroupId, (items) =>
        items.filter((item) => item.id !== itemId)
      )
    );
  }, []);

  const duplicateItem = useCallback((itemId: string, parentGroupId: string) => {
    setDraftRoot((prev) =>
      findAndUpdateInGroup(prev, parentGroupId, (items) => {
        const index = items.findIndex((item) => item.id === itemId);
        if (index === -1) return items;
        const cloned = deepCloneItem(items[index]);
        const newItems = [...items];
        newItems.splice(index + 1, 0, cloned);

        return newItems;
      })
    );
  }, []);

  const turnIntoGroup = useCallback((ruleId: string, parentGroupId: string) => {
    setDraftRoot((prev) =>
      findAndUpdateInGroup(prev, parentGroupId, (items) => {
        const index = items.findIndex(
          (item) => item.id === ruleId && item.type === 'rule'
        );
        if (index === -1) return items;
        const rule = items[index] as FilterRule;
        const newGroup: FilterGroup = {
          id: createId(),
          type: 'group',
          connector: 'and',
          items: [rule]
        };
        const newItems = [...items];
        newItems[index] = newGroup;

        return newItems;
      })
    );
  }, []);

  const updateRule = useCallback(
    (ruleId: string, updates: Partial<FilterRule>) => {
      setDraftRoot((prev) => updateRuleInGroup(prev, ruleId, updates));
    },
    []
  );

  const updateGroupConnector = useCallback(
    (groupId: string, connector: FilterConnector) => {
      setDraftRoot((prev) =>
        updateGroupConnectorInTree(prev, groupId, connector)
      );
    },
    []
  );

  const clearAll = useCallback(() => {
    setDraftRoot(createRootGroup());
  }, []);

  const apply = useCallback(() => {
    setAppliedRoot(draftRoot);
    setIsActive(draftRoot.items.length > 0);
  }, [draftRoot]);

  const filterData = useCallback(
    <TData>(data: TData[]): TData[] => {
      if (!isActive || appliedRoot.items.length === 0) return data;

      return data.filter((row) =>
        evaluateGroup(row, appliedRoot, options.fields)
      );
    },
    [isActive, appliedRoot, options.fields]
  );

  return {
    root: draftRoot,
    isActive,
    activeRuleCount,
    hasPendingChanges,
    fields: options.fields,
    initialize,
    addRule,
    addGroup,
    removeItem,
    duplicateItem,
    turnIntoGroup,
    updateRule,
    updateGroupConnector,
    clearAll,
    apply,
    filterData
  };
}
