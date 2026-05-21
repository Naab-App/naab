import { useEffect, useRef, useSyncExternalStore } from 'react';
import type {
  FilterConnector,
  FilterFieldDefinition,
  FilterGroup,
  FilterItem,
  FilterOperator,
  FilterRule
} from '@/@types/common/advanced-filters';
import { matchesDateRule } from '@naab/shared/listing';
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

interface AdvancedFiltersSnapshot {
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
interface FilterTransforms {
  group?: (group: FilterGroup) => FilterGroup;
  rule?: (rule: FilterRule) => FilterRule;
}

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

interface AdvancedFiltersController extends AdvancedFiltersResultHook {
  setFields: (fields: FilterFieldDefinition[]) => void;
}

function createEmptyRule(fields: FilterFieldDefinition[]): FilterRule {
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

function createEmptyGroup(fields: FilterFieldDefinition[]): FilterGroup {
  return {
    id: createClientId(),
    type: 'group',
    connector: 'and',
    items: [createEmptyRule(fields)]
  };
}

function createRootGroup(): FilterGroup {
  return { id: 'root', type: 'group', connector: 'and', items: [] };
}

function cloneRootGroup(group: FilterGroup): FilterGroup {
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

function updateGroup(
  group: FilterGroup,
  targetGroupId: string,
  updater: (group: FilterGroup) => FilterGroup
): FilterGroup {
  return mapFilterItem(group, {
    group: (current) =>
      current.id === targetGroupId ? updater(current) : current
  }) as FilterGroup;
}

function updateRuleInGroup(
  group: FilterGroup,
  ruleId: string,
  updates: Partial<FilterRule>
): FilterGroup {
  return mapFilterItem(group, {
    rule: (rule) => (rule.id === ruleId ? { ...rule, ...updates } : rule)
  }) as FilterGroup;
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

function isRuleValid(rule: FilterRule): boolean {
  if (!rule.field || !rule.operator) return false;
  if (isNoValueOperator(rule.operator)) return true;
  const value = rule.value;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'string') return value.trim().length > 0;
  if (typeof value === 'number' || typeof value === 'boolean') return true;

  return false;
}

function countRulesInGroup(group: FilterGroup): number {
  let count = 0;
  forEachRule(group, (rule) => {
    if (isRuleValid(rule)) count += 1;
  });

  return count;
}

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
  if (!backendOperator) {
    return true;
  }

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
  const evaluateItem = (item: FilterItem) =>
    item.type === 'rule'
      ? evaluateRule(row, item, fields)
      : evaluateGroup(row, item, fields);

  return group.connector === 'and'
    ? group.items.every(evaluateItem)
    : group.items.some(evaluateItem);
}

function serializedFilterFor(
  root: FilterGroup,
  isActive: boolean
): string | undefined {
  return isActive ? serializeFilterForBackend(root) : undefined;
}

function createSnapshot(
  state: AdvancedFiltersState,
  feature: string | undefined
): AdvancedFiltersSnapshot {
  return {
    root: state.draftRoot,
    appliedRoot: state.appliedRoot,
    isActive: state.isActive,
    activeRuleCount: countRulesInGroup(state.appliedRoot),
    hasPendingChanges:
      JSON.stringify(state.draftRoot) !== JSON.stringify(state.appliedRoot),
    serializedFilter: serializedFilterFor(state.appliedRoot, state.isActive),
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
    for (const listener of listeners) listener();
  };

  const setState = (
    updater: (previousState: AdvancedFiltersState) => AdvancedFiltersState
  ) => {
    const nextState = updater(state);
    if (nextState === state) return;
    state = nextState;
    notify();
  };

  const updateDraftRoot = (
    updater: (previousRoot: FilterGroup) => FilterGroup
  ) => {
    setState((previousState) => {
      const nextDraftRoot = updater(previousState.draftRoot);
      if (nextDraftRoot === previousState.draftRoot) return previousState;

      return { ...previousState, draftRoot: nextDraftRoot };
    });
  };

  const commitAppliedRoot = (
    appliedRoot: FilterGroup,
    patch: Partial<AdvancedFiltersState> = {}
  ) => {
    const serializedFilter = serializeFilterForBackend(appliedRoot);
    setState((previousState) => ({
      ...previousState,
      ...patch,
      appliedRoot,
      isActive: serializedFilter !== undefined
    }));
    getOnApply()?.(serializedFilter);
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
      return (
        JSON.stringify(state.draftRoot) !== JSON.stringify(state.appliedRoot)
      );
    },
    get serializedFilter() {
      return serializedFilterFor(state.appliedRoot, state.isActive);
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
        if (
          JSON.stringify(nextDraftRoot) ===
          JSON.stringify(previousState.draftRoot)
        ) {
          return previousState;
        }

        return { ...previousState, draftRoot: nextDraftRoot };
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
          const items = [...group.items];
          items.splice(index + 1, 0, deepCloneItem(group.items[index]));

          return { ...group, items };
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
          const items = [...group.items];
          items[index] = {
            id: createClientId(),
            type: 'group',
            connector: 'and',
            items: [group.items[index] as FilterRule]
          };

          return { ...group, items };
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
        updateGroup(previousRoot, groupId, (group) => ({ ...group, connector }))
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
      commitAppliedRoot(cloneRootGroup(root), {
        draftRoot: root,
        savedFilter: saved,
        savedFilterSource: source
      });
      if (context) getOnSavedFilterContextLoad()?.(context);
    },
    getSavedFilterContext() {
      return getSavedFilterContext();
    },
    apply() {
      commitAppliedRoot(cloneRootGroup(state.draftRoot));
    },
    filterData<TData>(data: TData[]): TData[] {
      if (!state.isActive || state.appliedRoot.items.length === 0) return data;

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
      if (fields === state.fields) return;
      setState((previousState) => ({ ...previousState, fields }));
    }
  };

  return controller;
}

export function useAdvancedFilters(
  props: AdvancedFiltersPropsHook
): AdvancedFiltersResultHook {
  const callbacksRef = useRef({
    onApply: props.onApply,
    savedFilterContext: props.savedFilterContext,
    onSavedFilterContextLoad: props.onSavedFilterContextLoad
  });
  callbacksRef.current = {
    onApply: props.onApply,
    savedFilterContext: props.savedFilterContext,
    onSavedFilterContextLoad: props.onSavedFilterContextLoad
  };

  const controllerRef = useRef<AdvancedFiltersController | undefined>(
    undefined
  );
  if (!controllerRef.current) {
    controllerRef.current = createAdvancedFiltersController(
      props.fields,
      props.feature,
      () => callbacksRef.current.onApply,
      () => callbacksRef.current.savedFilterContext,
      () => callbacksRef.current.onSavedFilterContextLoad,
      props.initialRoot
    );
  }

  useEffect(() => {
    controllerRef.current?.setFields(props.fields);
  }, [props.fields]);

  return controllerRef.current;
}

function subscribeOptional(
  advancedFilters: AdvancedFiltersResultHook | undefined
): (listener: StoreListener) => () => void {
  return advancedFilters?.subscribe ?? (() => () => undefined);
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
  const subscribe = subscribeOptional(advancedFilters);
  const getSelected = () =>
    advancedFilters ? selector(advancedFilters.getSnapshot()) : fallback;

  return useSyncExternalStore(subscribe, getSelected, getSelected);
}
