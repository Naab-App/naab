import type { QueryClient } from '@tanstack/react-query';
import { savedFiltersKeys } from './keys';
import type {
  CreateSavedFilterRequest,
  SavedFilterResponse,
  UpdateSavedFilterRequest
} from './types';

export interface SavedFilterOptimisticContext {
  previousList: SavedFilterResponse[] | undefined;
  hadPreviousList: boolean;
  tempId?: string;
}

export async function onMutateCreateSavedFilter(
  queryClient: QueryClient,
  newFilter: CreateSavedFilterRequest
): Promise<SavedFilterOptimisticContext> {
  await queryClient.cancelQueries({
    queryKey: savedFiltersKeys.list(newFilter.feature)
  });

  const previousList = queryClient.getQueryData<SavedFilterResponse[]>(
    savedFiltersKeys.list(newFilter.feature)
  );
  const hadPreviousList = queryClient.getQueryState(
    savedFiltersKeys.list(newFilter.feature)
  );

  const optimisticFilter: SavedFilterResponse = {
    id: crypto.randomUUID(),
    name: newFilter.name,
    feature: newFilter.feature,
    filterData: newFilter.filterData,
    organizationId: '',
    createdBy: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  queryClient.setQueryData<SavedFilterResponse[]>(
    savedFiltersKeys.list(newFilter.feature),
    (old) => {
      if (!old) return [optimisticFilter];

      return [...old, optimisticFilter];
    }
  );

  return {
    previousList,
    hadPreviousList: !!hadPreviousList,
    tempId: optimisticFilter.id
  };
}

export function setCreatedSavedFilterIdFromResponse(
  queryClient: QueryClient,
  feature: string,
  tempId: string,
  data: SavedFilterResponse
): void {
  queryClient.setQueryData<SavedFilterResponse[]>(
    savedFiltersKeys.list(feature),
    (old) => {
      if (!old) return old;

      return old.map((filter) =>
        filter.id === tempId ? data : filter
      );
    }
  );
}

export function setSavedFilterFromResponse(
  queryClient: QueryClient,
  feature: string,
  filterId: string,
  data: SavedFilterResponse
): void {
  queryClient.setQueryData<SavedFilterResponse[]>(
    savedFiltersKeys.list(feature),
    (old) => {
      if (!old) return old;

      return old.map((filter) => (filter.id === filterId ? data : filter));
    }
  );
}

export async function onMutateUpdateSavedFilter(
  queryClient: QueryClient,
  filterId: string,
  updates: UpdateSavedFilterRequest,
  feature: string
): Promise<SavedFilterOptimisticContext> {
  await queryClient.cancelQueries({
    queryKey: savedFiltersKeys.list(feature)
  });

  const previousList = queryClient.getQueryData<SavedFilterResponse[]>(
    savedFiltersKeys.list(feature)
  );
  const hadPreviousList = queryClient.getQueryState(
    savedFiltersKeys.list(feature)
  );

  queryClient.setQueryData<SavedFilterResponse[]>(
    savedFiltersKeys.list(feature),
    (old) => {
      if (!old) return old;

      return old.map((filter) =>
        filter.id === filterId
          ? { ...filter, ...updates, updatedAt: new Date().toISOString() }
          : filter
      );
    }
  );

  return { previousList, hadPreviousList: !!hadPreviousList };
}

export async function onMutateDeleteSavedFilter(
  queryClient: QueryClient,
  filterId: string,
  feature: string
): Promise<SavedFilterOptimisticContext> {
  await queryClient.cancelQueries({
    queryKey: savedFiltersKeys.list(feature)
  });

  const previousList = queryClient.getQueryData<SavedFilterResponse[]>(
    savedFiltersKeys.list(feature)
  );
  const hadPreviousList = queryClient.getQueryState(
    savedFiltersKeys.list(feature)
  );

  queryClient.setQueryData<SavedFilterResponse[]>(
    savedFiltersKeys.list(feature),
    (old) => {
      if (!old) return old;

      return old.filter((filter) => filter.id !== filterId);
    }
  );

  return { previousList, hadPreviousList: !!hadPreviousList };
}

export function onErrorSavedFilter(
  queryClient: QueryClient,
  feature: string,
  context: SavedFilterOptimisticContext | undefined
): void {
  if (!context) return;

  if (context.previousList !== undefined) {
    queryClient.setQueryData(
      savedFiltersKeys.list(feature),
      context.previousList
    );

    return;
  }

  if (!context.hadPreviousList) {
    queryClient.removeQueries({
      queryKey: savedFiltersKeys.list(feature),
      exact: true
    });
  }
}

export function onSettledSavedFilter(
  queryClient: QueryClient,
  feature?: string
): void {
  if (feature) {
    queryClient.invalidateQueries({
      queryKey: savedFiltersKeys.list(feature)
    });
  } else {
    queryClient.invalidateQueries({ queryKey: savedFiltersKeys.all });
  }
}
