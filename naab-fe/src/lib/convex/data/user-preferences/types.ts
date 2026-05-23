import type { UnbrandConvexIds } from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

export type UpdateUserPreferencesRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.userPreferences.updateMy>
>;
export type UpdateUserPreferencesPatch = Partial<UpdateUserPreferencesRequest>;
export type UpdateUserPreferencesResponse = FunctionReturnType<
  typeof api.userPreferences.updateMy
>;
export type RemoteUserPreferences = UnbrandConvexIds<
  FunctionReturnType<typeof api.userPreferences.getMy>
>;

export interface UserPreferencesQueryOptions {
  enabled?: boolean;
}
