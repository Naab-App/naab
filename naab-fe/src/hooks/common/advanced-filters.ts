import { useEffect, useRef, useSyncExternalStore } from 'react';
import type {
  FilterConnector,
  FilterFieldDefinition,
  FilterGroup,
  FilterRule
} from '@/@types/common/advanced-filters';
import { filterDataByAppliedRoot } from '@/hooks/common/advanced-filters-evaluate';
import {
  cloneRootGroup,
  countRulesInGroup,
  createEmptyGroup,
  createEmptyRule,
  createRootGroup,
  duplicateItemInGroup,
  turnRuleIntoGroup,
  updateGroup,
  updateGroupConnector as updateGroupConnectorInTree,
  updateRuleInGroup
} from '@/hooks/common/advanced-filters-tree';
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
        updateGroup(previousRoot, parentGroupId, (group) =>
          duplicateItemInGroup(group, itemId)
        )
      );
    },
    turnIntoGroup(ruleId: string, parentGroupId: string) {
      updateDraftRoot((previousRoot) =>
        updateGroup(previousRoot, parentGroupId, (group) =>
          turnRuleIntoGroup(group, ruleId)
        )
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
      return filterDataByAppliedRoot(
        data,
        state.appliedRoot,
        state.fields,
        state.isActive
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
