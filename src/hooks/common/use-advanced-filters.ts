import { useEffect, useRef, useSyncExternalStore } from 'react';
import type {
  FilterConnector,
  FilterFieldDefinition,
  FilterGroup,
  FilterItem,
  FilterOperator,
  FilterRule
} from '@/@types/common/advanced-filters';
import { OPERATORS_BY_TYPE } from '@/@types/common/advanced-filters';
import { serializeFilterForBackend } from '@/utils/common/filter-serializer';

interface UseAdvancedFiltersOptions {
  fields: FilterFieldDefinition[];
  feature?: string;
  initialRoot?: FilterGroup;
  onApply?: (serializedFilter: string | undefined) => void;
}

interface SavedFilterRef {
  id: string;
  name: string;
}

interface AdvancedFiltersState {
  draftRoot: FilterGroup;
  appliedRoot: FilterGroup;
  isActive: boolean;
  fields: FilterFieldDefinition[];
  savedFilter: SavedFilterRef | null;
}

export interface AdvancedFiltersSnapshot {
  root: FilterGroup;
  appliedRoot: FilterGroup;
  isActive: boolean;
  activeRuleCount: number;
  hasPendingChanges: boolean;
  serializedFilter: string | undefined;
  fields: FilterFieldDefinition[];
  savedFilter: SavedFilterRef | null;
  feature: string | undefined;
}

type StoreListener = () => void;

export interface UseAdvancedFiltersReturn {
  readonly root: FilterGroup;
  readonly isActive: boolean;
  readonly activeRuleCount: number;
  readonly hasPendingChanges: boolean;
  readonly serializedFilter: string | undefined;
  readonly fields: FilterFieldDefinition[];
  readonly feature: string | undefined;
  readonly savedFilter: SavedFilterRef | null;
  initialize: () => void;
  addRule: (groupId: string) => void;
  addGroup: (parentGroupId: string) => void;
  removeItem: (itemId: string, parentGroupId: string) => void;
  duplicateItem: (itemId: string, parentGroupId: string) => void;
  turnIntoGroup: (ruleId: string, parentGroupId: string) => void;
  updateRule: (ruleId: string, updates: Partial<FilterRule>) => void;
  updateGroupConnector: (groupId: string, connector: FilterConnector) => void;
  clearAll: () => void;
  apply: () => void;
  setSavedFilter: (saved: SavedFilterRef | null) => void;
  loadFilter: (root: FilterGroup, saved: SavedFilterRef) => void;
  filterData: <TData>(data: TData[]) => TData[];
  subscribe: (listener: StoreListener) => () => void;
  getSnapshot: () => AdvancedFiltersSnapshot;
}

interface AdvancedFiltersController extends UseAdvancedFiltersReturn {
  setFields: (fields: FilterFieldDefinition[]) => void;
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

function cloneRootGroup(group: FilterGroup): FilterGroup {
  return {
    ...group,
    items: [...group.items]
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
      if (isRuleValid(item)) {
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
    case 'date':
      return evaluateStringRule(String(rawValue ?? ''), operator, rule.value);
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

function areGroupsEqual(a: FilterGroup, b: FilterGroup): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function createSnapshot(
  state: AdvancedFiltersState,
  feature: string | undefined
): AdvancedFiltersSnapshot {
  const activeRuleCount = countRulesInGroup(state.appliedRoot);
  const hasPendingChanges = !areGroupsEqual(state.draftRoot, state.appliedRoot);

  return {
    root: state.draftRoot,
    appliedRoot: state.appliedRoot,
    isActive: state.isActive,
    activeRuleCount,
    hasPendingChanges,
    serializedFilter: state.isActive
      ? serializeFilterForBackend(state.appliedRoot)
      : undefined,
    fields: state.fields,
    savedFilter: state.savedFilter,
    feature
  };
}

function createAdvancedFiltersController(
  initialFields: FilterFieldDefinition[],
  featureName: string | undefined,
  getOnApply: () =>
    | ((serializedFilter: string | undefined) => void)
    | undefined,
  initialRoot?: FilterGroup
): AdvancedFiltersController {
  const listeners = new Set<StoreListener>();
  const hasInitialRoot =
    initialRoot !== undefined && initialRoot.items.length > 0;
  const initialSerializedFilter = hasInitialRoot
    ? serializeFilterForBackend(initialRoot)
    : undefined;
  let state: AdvancedFiltersState = {
    draftRoot: hasInitialRoot ? initialRoot : createRootGroup(),
    appliedRoot: hasInitialRoot
      ? cloneRootGroup(initialRoot)
      : createRootGroup(),
    isActive: initialSerializedFilter !== undefined,
    fields: initialFields,
    savedFilter: null
  };

  const notify = () => {
    listeners.forEach((listener) => listener());
  };

  const setState = (
    updater: (previousState: AdvancedFiltersState) => AdvancedFiltersState
  ) => {
    const nextState = updater(state);
    if (nextState === state) {
      return;
    }
    state = nextState;
    notify();
  };

  const updateDraftRoot = (
    updater: (previousRoot: FilterGroup) => FilterGroup
  ) => {
    setState((previousState) => {
      const nextDraftRoot = updater(previousState.draftRoot);
      if (nextDraftRoot === previousState.draftRoot) {
        return previousState;
      }

      return {
        ...previousState,
        draftRoot: nextDraftRoot
      };
    });
  };

  const controller: AdvancedFiltersController = {
    get root() {
      return state.draftRoot;
    },
    get isActive() {
      return state.isActive;
    },
    get activeRuleCount() {
      return countRulesInGroup(state.appliedRoot);
    },
    get hasPendingChanges() {
      return !areGroupsEqual(state.draftRoot, state.appliedRoot);
    },
    get serializedFilter() {
      return state.isActive
        ? serializeFilterForBackend(state.appliedRoot)
        : undefined;
    },
    get fields() {
      return state.fields;
    },
    get feature() {
      return featureName;
    },
    get savedFilter() {
      return state.savedFilter;
    },
    initialize() {
      setState((previousState) => {
        const nextDraftRoot = cloneRootGroup(previousState.appliedRoot);
        if (areGroupsEqual(nextDraftRoot, previousState.draftRoot)) {
          return previousState;
        }

        return {
          ...previousState,
          draftRoot: nextDraftRoot
        };
      });
    },
    addRule(groupId: string) {
      updateDraftRoot((previousRoot) =>
        findAndUpdateInGroup(previousRoot, groupId, (items) => [
          ...items,
          createEmptyRule(state.fields)
        ])
      );
    },
    addGroup(parentGroupId: string) {
      updateDraftRoot((previousRoot) =>
        findAndUpdateInGroup(previousRoot, parentGroupId, (items) => [
          ...items,
          createEmptyGroup(state.fields)
        ])
      );
    },
    removeItem(itemId: string, parentGroupId: string) {
      updateDraftRoot((previousRoot) =>
        findAndUpdateInGroup(previousRoot, parentGroupId, (items) =>
          items.filter((item) => item.id !== itemId)
        )
      );
    },
    duplicateItem(itemId: string, parentGroupId: string) {
      updateDraftRoot((previousRoot) =>
        findAndUpdateInGroup(previousRoot, parentGroupId, (items) => {
          const index = items.findIndex((item) => item.id === itemId);
          if (index === -1) return items;
          const cloned = deepCloneItem(items[index]);
          const newItems = [...items];
          newItems.splice(index + 1, 0, cloned);

          return newItems;
        })
      );
    },
    turnIntoGroup(ruleId: string, parentGroupId: string) {
      updateDraftRoot((previousRoot) =>
        findAndUpdateInGroup(previousRoot, parentGroupId, (items) => {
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
    },
    updateRule(ruleId: string, updates: Partial<FilterRule>) {
      updateDraftRoot((previousRoot) =>
        updateRuleInGroup(previousRoot, ruleId, updates)
      );
    },
    updateGroupConnector(groupId: string, connector: FilterConnector) {
      updateDraftRoot((previousRoot) =>
        updateGroupConnectorInTree(previousRoot, groupId, connector)
      );
    },
    clearAll() {
      setState((previousState) => ({
        ...previousState,
        draftRoot: createRootGroup(),
        appliedRoot: createRootGroup(),
        isActive: false,
        savedFilter: null
      }));
      getOnApply()?.(undefined);
    },
    setSavedFilter(saved: SavedFilterRef | null) {
      setState((previousState) => ({
        ...previousState,
        savedFilter: saved
      }));
    },
    loadFilter(root: FilterGroup, saved: SavedFilterRef) {
      const nextAppliedRoot = cloneRootGroup(root);
      const serializedFilter = serializeFilterForBackend(nextAppliedRoot);
      const isActive = serializedFilter !== undefined;

      setState((previousState) => ({
        ...previousState,
        draftRoot: root,
        appliedRoot: nextAppliedRoot,
        isActive,
        savedFilter: saved
      }));
      getOnApply()?.(serializedFilter);
    },
    apply() {
      const nextAppliedRoot = cloneRootGroup(state.draftRoot);
      const serializedFilter = serializeFilterForBackend(nextAppliedRoot);
      const isActive = serializedFilter !== undefined;

      setState((previousState) => ({
        ...previousState,
        appliedRoot: nextAppliedRoot,
        isActive
      }));
      getOnApply()?.(serializedFilter);
    },
    filterData<TData>(data: TData[]): TData[] {
      if (!state.isActive || state.appliedRoot.items.length === 0) {
        return data;
      }

      return data.filter((row) =>
        evaluateGroup(row, state.appliedRoot, state.fields)
      );
    },
    subscribe(listener: StoreListener) {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot() {
      return createSnapshot(state, featureName);
    },
    setFields(fields: FilterFieldDefinition[]) {
      if (fields === state.fields) {
        return;
      }
      setState((previousState) => ({
        ...previousState,
        fields
      }));
    }
  };

  return controller;
}

export function useAdvancedFilters(
  options: UseAdvancedFiltersOptions
): UseAdvancedFiltersReturn {
  const onApplyRef = useRef(options.onApply);
  onApplyRef.current = options.onApply;

  const controllerRef = useRef<AdvancedFiltersController | undefined>(
    undefined
  );
  if (!controllerRef.current) {
    controllerRef.current = createAdvancedFiltersController(
      options.fields,
      options.feature,
      () => onApplyRef.current,
      options.initialRoot
    );
  }

  useEffect(() => {
    controllerRef.current?.setFields(options.fields);
  }, [options.fields]);

  return controllerRef.current;
}

export function useAdvancedFiltersSelector<TSelected>(
  advancedFilters: UseAdvancedFiltersReturn,
  selector: (snapshot: AdvancedFiltersSnapshot) => TSelected
): TSelected {
  return useSyncExternalStore(
    advancedFilters.subscribe,
    () => selector(advancedFilters.getSnapshot()),
    () => selector(advancedFilters.getSnapshot())
  );
}
