import { apiClient } from '@/api/openapi-instance';

import type {
  GroupedPermissionsResponse,
  MemberPermissionsResponse,
  MyPermissionsResponse,
  SetMemberPermissionsRequest
} from './types';

async function getMyPermissionsFn() {
  const response = await apiClient.GET('/api/v1/roles/me/permissions');

  if (response.data === undefined) {
    throw new Error('No data returned from get my permissions');
  }

  return response.data as MyPermissionsResponse;
}

async function getGroupedPermissionsFn() {
  const response = await apiClient.GET('/api/v1/roles/permissions/grouped');

  if (response.data === undefined) {
    throw new Error('No data returned from get grouped permissions');
  }

  return response.data as GroupedPermissionsResponse;
}

async function getMemberPermissionsFn(memberId: string) {
  const response = await apiClient.GET(
    '/api/v1/roles/members/{memberId}/permissions',
    {
      params: { path: { memberId } }
    }
  );

  if (response.data === undefined) {
    throw new Error('No data returned from get member permissions');
  }

  return response.data as MemberPermissionsResponse;
}

async function setMemberPermissionsFn(
  memberId: string,
  body: SetMemberPermissionsRequest
) {
  const response = await apiClient.PUT(
    '/api/v1/roles/members/{memberId}/permissions',
    {
      params: { path: { memberId } },
      body
    }
  );

  if (response.data === undefined) {
    throw new Error('No data returned from set member permissions');
  }

  return response.data as MemberPermissionsResponse;
}

async function resetMemberPermissionsFn(memberId: string) {
  const response = await apiClient.DELETE(
    '/api/v1/roles/members/{memberId}/permissions',
    {
      params: { path: { memberId } }
    }
  );

  if (response.data === undefined) {
    throw new Error('No data returned from reset member permissions');
  }

  return response.data as MemberPermissionsResponse;
}

export const functions = {
  getMyPermissions: getMyPermissionsFn,
  getGroupedPermissions: getGroupedPermissionsFn,
  getMemberPermissions: getMemberPermissionsFn,
  setMemberPermissions: setMemberPermissionsFn,
  resetMemberPermissions: resetMemberPermissionsFn
};

export {
  getMyPermissionsFn,
  getGroupedPermissionsFn,
  getMemberPermissionsFn,
  setMemberPermissionsFn,
  resetMemberPermissionsFn
};
