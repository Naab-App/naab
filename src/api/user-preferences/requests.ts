import { apiClient } from '@/api/openapi-instance';

import type {
  UpdateUserPreferencesRequest,
  UserPreferencesResponse
} from './types';

export async function getUserPreferencesFn(): Promise<UserPreferencesResponse> {
  const response = await apiClient.GET('/api/v1/user-preferences');

  if (response.data === undefined) {
    throw new Error('No data returned from get user preferences');
  }

  return response.data as UserPreferencesResponse;
}

export async function updateUserPreferencesFn(
  body: UpdateUserPreferencesRequest
): Promise<UserPreferencesResponse> {
  const response = await apiClient.PATCH('/api/v1/user-preferences', { body });

  if (response.data === undefined) {
    throw new Error('No data returned from update user preferences');
  }

  return response.data as UserPreferencesResponse;
}

export const functions = {
  getUserPreferences: getUserPreferencesFn,
  updateUserPreferences: updateUserPreferencesFn
};
