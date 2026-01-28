import { apiClient } from '@/api/openapi-instance';

import type { MyPermissionsResponse } from './types';

export async function getMyPermissionsFn() {
  const response = await apiClient.GET('/api/v1/organizations/me/permissions');

  if (response.data === undefined) {
    throw new Error('No data returned from get my permissions');
  }

  return response.data as MyPermissionsResponse;
}
