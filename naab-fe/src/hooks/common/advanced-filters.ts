import { useEffect, useRef, useSyncExternalStore } from 'react';
import type {
  FilterConnector,
  FilterFieldDefinition,
  FilterGroup,
  FilterItem,
  FilterOperator,
  FilterRule
} from '@/@types/common/advanced-filters';
import {
  getDefaultOperatorForField,
  getDefaultValueForField,
  isNoValueOperator
} from '@/utils/common/advanced-filter-defaults';
import { createClientId } from '@/utils/common/client-id';
import { serializeFilterForBackend } from '@/utils/common/filter-serializer';

interface AdvancedFiltersPropsHook {
  fields: FilterFieldDefinition[];
  feature?: string;
  initialRoot?: FilterGroup;
  onApply?: (serializedFilter: string | undefined) => void;
  savedFilterContext?: Record<string, unknown>;
  onSavedFilterContextLoad?: (context: Record<string, unknown>) => void;
}

interface SavedFilterRef {
  id: string;
  name: string;
}

export type SavedFilterActivationSource = 'manual' | 'tab';

interface AdvancedFiltersState {
  draftRoot: FilterGroup;
  appliedRoot: FilterGroup;
  isActive: boolean;
  fields: FilterFieldDefinition[];
  savedFilter: SavedFilterRef | null;
  savedFilterSource: SavedFilterActivationSource | null;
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
  savedFilterSource: SavedFilterActivationSource | null;
  feature: string | undefined;
}

type StoreListener = () => void;

export interface AdvancedFiltersResultHook {
  readonly root: FilterGroup;
  readonly isActive: boolean;
  readonly activeRuleCount: number;
  readonly hasPendingChanges: boolean;
  readonly serializedFilter: string | undefined;
  readonly fields: FilterFieldDefinition[];
  readonly feature: string | undefined;
  readonly savedFilter: SavedFilterRef | null;
  readonly savedFilterSource: SavedFilterActivationSource | null;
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
  setSavedFilter: (
    saved: SavedFilterRef | null,
    source?: SavedFilterActivationSource
  ) => void;
  loadFilter: (
    root: FilterGroup,
    saved: SavedFilterRef,
    context?: Record<string, unknown>,
    source?: SavedFilterActivationSource
  ) => void;
  getSavedFilterContext: () => Record<string, unknown> | undefined;
  filterData: <TData>(data: TData[]) => TData[];
  subscribe: (listener: StoreListener) => () => void;
  getSnapshot: () => AdvancedFiltersSnapshot;
}

export type UseAdvancedFiltersReturn = AdvancedFiltersResultHook;

interface AdvancedFiltersController extends AdvancedFiltersResultHook {
  setFields: (fields: FilterFieldDefinition[]) => void;
}

function createId(): string {
  return createClientId();
}

function createEmptyRule(fields: FilterFieldDefinition[]): FilterRule {
  const firstField = fields[0];
  const fieldId = firstField?.id ?? '';
  const operator = getDefaultOperatorForField(fields, fieldId);

  return {
    id: createId(),
    type: 'rule',
    field: fieldId,
    operator,
    value: getDefaultValueForField(fields, fieldId, operator)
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

function mapFilterItem(
  item: FilterItem,
  transforms: {
    group?: (group: FilterGroup) => FilterGroup;
    rule?: (rule: FilterRule) => FilterRule;
  }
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

function mapFilterGroup(
  group: FilterGroup,
  transforms: {
    group?: (group: FilterGroup) => FilterGroup;
    rule?: (rule: FilterRule) => FilterRule;
  }
): FilterGroup {
  return mapFilterItem(group, transforms) as FilterGroup;
}

function updateGroup(
  group: FilterGroup,
  targetGroupId: string,
  updater: (group: FilterGroup) => FilterGroup
): FilterGroup {
  return mapFilterGroup(group, {
    group: (currentGroup) =>
      currentGroup.id === targetGroupId ? updater(currentGroup) : currentGroup
  });
}

function updateRuleInGroup(
  group: FilterGroup,
  ruleId: string,
  updates: Partial<FilterRule>
): FilterGroup {
  return mapFilterGroup(group, {
    rule: (rule) => (rule.id === ruleId ? { ...rule, ...updates } : rule)
  });
}

function forEachRule(
  group: FilterGroup,
  visitor: (rule: FilterRule) => void
): void {
  for (const item of group.items) {
    if (item.type === 'rule') {
      visitor(item);

      continue;
    }

    forEachRule(item, visitor);
  }
}

function countRulesInGroup(group: FilterGroup): number {
  let count = 0;

  forEachRule(group, (rule) => {
    if (isRuleValid(rule)) {
      count += 1;
    }
  });

  return count;
}

function isRuleValid(rule: FilterRule): boolean {
  if (!rule.field || !rule.operator) return false;
  if (isNoValueOperator(rule.operator)) return true;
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
      return evaluateBooleanRule(!!rawValue, operator);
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

  const evaluateItem = (item: FilterItem) => {
    if (item.type === 'rule') {
      return evaluateRule(row, item, fields);
    }

    return evaluateGroup(row, item, fields);
  };

  return group.connector === 'and'
    ? group.items.every(evaluateItem)
    : group.items.some(evaluateItem);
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
    savedFilterSource: state.savedFilterSource,
    feature
  };
}

function createAdvancedFiltersController(
  initialFields: FilterFieldDefinition[],
  featureName: string | undefined,
  getOnApply: () =>
    | ((serializedFilter: string | undefined) => void)
    | undefined,
  getSavedFilterContext: () => Record<string, unknown> | undefined,
  getOnSavedFilterContextLoad: () =>
    | ((context: Record<string, unknown>) => void)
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
    savedFilter: null,
    savedFilterSource: null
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
    get savedFilterSource() {
      return state.savedFilterSource;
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
        updateGroup(previousRoot, groupId, (group) => ({
          ...group,
          items: [...group.items, createEmptyRule(state.fields)]
        }))
      );
    },
    addGroup(parentGroupId: string) {
      updateDraftRoot((previousRoot) =>
        updateGroup(previousRoot, parentGroupId, (group) => ({
          ...group,
          items: [...group.items, createEmptyGroup(state.fields)]
        }))
      );
    },
    removeItem(itemId: string, parentGroupId: string) {
      updateDraftRoot((previousRoot) =>
        updateGroup(previousRoot, parentGroupId, (group) => ({
          ...group,
          items: group.items.filter((item) => item.id !== itemId)
        }))
      );
    },
    duplicateItem(itemId: string, parentGroupId: string) {
      updateDraftRoot((previousRoot) =>
        updateGroup(previousRoot, parentGroupId, (group) => {
          const index = group.items.findIndex((item) => item.id === itemId);
          if (index === -1) return group;
          const cloned = deepCloneItem(group.items[index]);
          const newItems = [...group.items];
          newItems.splice(index + 1, 0, cloned);

          return {
            ...group,
            items: newItems
          };
        })
      );
    },
    turnIntoGroup(ruleId: string, parentGroupId: string) {
      updateDraftRoot((previousRoot) =>
        updateGroup(previousRoot, parentGroupId, (group) => {
          const index = group.items.findIndex(
            (item) => item.id === ruleId && item.type === 'rule'
          );
          if (index === -1) return group;
          const rule = group.items[index] as FilterRule;
          const newGroup: FilterGroup = {
            id: createId(),
            type: 'group',
            connector: 'and',
            items: [rule]
          };
          const newItems = [...group.items];
          newItems[index] = newGroup;

          return {
            ...group,
            items: newItems
          };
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
        updateGroup(previousRoot, groupId, (group) => ({
          ...group,
          connector
        }))
      );
    },
    clearAll() {
      setState((previousState) => ({
        ...previousState,
        draftRoot: createRootGroup(),
        appliedRoot: createRootGroup(),
        isActive: false,
        savedFilter: null,
        savedFilterSource: null
      }));
      getOnApply()?.(undefined);
    },
    setSavedFilter(
      saved: SavedFilterRef | null,
      source: SavedFilterActivationSource = 'manual'
    ) {
      setState((previousState) => ({
        ...previousState,
        savedFilter: saved,
        savedFilterSource: saved ? source : null
      }));
    },
    loadFilter(
      root: FilterGroup,
      saved: SavedFilterRef,
      context?: Record<string, unknown>,
      source: SavedFilterActivationSource = 'manual'
    ) {
      const nextAppliedRoot = cloneRootGroup(root);
      const serializedFilter = serializeFilterForBackend(nextAppliedRoot);
      const isActive = serializedFilter !== undefined;

      setState((previousState) => ({
        ...previousState,
        draftRoot: root,
        appliedRoot: nextAppliedRoot,
        isActive,
        savedFilter: saved,
        savedFilterSource: source
      }));
      getOnApply()?.(serializedFilter);
      if (context) {
        getOnSavedFilterContextLoad()?.(context);
      }
    },
    getSavedFilterContext() {
      return getSavedFilterContext();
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
  props: AdvancedFiltersPropsHook
): AdvancedFiltersResultHook {
  const onApplyRef = useRef(props.onApply);
  onApplyRef.current = props.onApply;
  const savedFilterContextRef = useRef(props.savedFilterContext);
  savedFilterContextRef.current = props.savedFilterContext;
  const onSavedFilterContextLoadRef = useRef(props.onSavedFilterContextLoad);
  onSavedFilterContextLoadRef.current = props.onSavedFilterContextLoad;

  const controllerRef = useRef<AdvancedFiltersController | undefined>(
    undefined
  );
  if (!controllerRef.current) {
    controllerRef.current = createAdvancedFiltersController(
      props.fields,
      props.feature,
      () => onApplyRef.current,
      () => savedFilterContextRef.current,
      () => onSavedFilterContextLoadRef.current,
      props.initialRoot
    );
  }

  useEffect(() => {
    controllerRef.current?.setFields(props.fields);
  }, [props.fields]);

  return controllerRef.current;
}

export function useAdvancedFiltersSelector<TSelected>(
  advancedFilters: AdvancedFiltersResultHook,
  selector: (snapshot: AdvancedFiltersSnapshot) => TSelected
): TSelected {
  return useSyncExternalStore(
    advancedFilters.subscribe,
    () => selector(advancedFilters.getSnapshot()),
    () => selector(advancedFilters.getSnapshot())
  );
}

export function useOptionalAdvancedFiltersSelector<TSelected>(
  advancedFilters: AdvancedFiltersResultHook | undefined,
  selector: (snapshot: AdvancedFiltersSnapshot) => TSelected,
  fallback: TSelected
): TSelected {
  return useSyncExternalStore(
    advancedFilters?.subscribe ?? (() => () => undefined),
    () =>
      advancedFilters ? selector(advancedFilters.getSnapshot()) : fallback,
    () => (advancedFilters ? selector(advancedFilters.getSnapshot()) : fallback)
  );
}
