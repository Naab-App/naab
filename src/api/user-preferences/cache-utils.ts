import type { QueryClient } from '@tanstack/react-query';
import { keys } from './keys';
import type {
  UpdateUserPreferencesRequest,
  UserPreferencesResponse
} from './types';

export interface UserPreferencesOptimisticContext {
  previousDetail: UserPreferencesResponse | undefined;
  hadDetail: boolean;
}

export async function onMutateUpdateUserPreferences(
  queryClient: QueryClient,
  updates: UpdateUserPreferencesRequest
): Promise<UserPreferencesOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: keys.detail() });

  const previousDetail = queryClient.getQueryData<UserPreferencesResponse>(
    keys.detail()
  );
  const hadDetail = !!queryClient.getQueryState(keys.detail());

  if (previousDetail) {
    queryClient.setQueryData<UserPreferencesResponse>(keys.detail(), {
      ...previousDetail,
      ...updates,
      updatedAt: new Date().toISOString()
    });
  }

  return { previousDetail, hadDetail };
}

export function onErrorUserPreferences(
  queryClient: QueryClient,
  context: UserPreferencesOptimisticContext | undefined
): void {
  if (!context) return;

  if (context.previousDetail) {
    queryClient.setQueryData(keys.detail(), context.previousDetail);

    return;
  }

  if (!context.hadDetail) {
    queryClient.removeQueries({ queryKey: keys.detail(), exact: true });
  }
}

export function onSuccessUserPreferences(
  queryClient: QueryClient,
  data: UserPreferencesResponse
): void {
  queryClient.setQueryData(keys.detail(), data);
}
