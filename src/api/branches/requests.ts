import { apiClient } from '@/api/openapi-instance';

import type {
  CreateBranchRequest,
  CreateBranchResponse,
  GetBranchesQueryParams,
  UpdateBranchRequest,
  UpdateBranchResponse
} from './types';

export async function getBranchesFn(params?: GetBranchesQueryParams) {
  const response = await apiClient.GET('/api/v1/branches', {
    params: {
      query: params
    }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from get branches');
  }

  return response.data;
}

export async function getBranchFn(branchId: string) {
  const response = await apiClient.GET('/api/v1/branches/{branchId}', {
    params: {
      path: { branchId }
    }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from get branch');
  }

  return response.data;
}

export async function createBranchFn(body: CreateBranchRequest) {
  const response = await apiClient.POST('/api/v1/branches', { body });

  if (response.data === undefined) {
    throw new Error('No data returned from create branch');
  }

  return response.data as CreateBranchResponse;
}

export async function updateBranchFn(
  branchId: string,
  body: UpdateBranchRequest
) {
  const response = await apiClient.PATCH('/api/v1/branches/{branchId}', {
    params: {
      path: { branchId }
    },
    body
  });

  if (response.data === undefined) {
    throw new Error('No data returned from update branch');
  }

  return response.data as UpdateBranchResponse;
}

export async function deleteBranchFn(branchId: string) {
  const response = await apiClient.DELETE('/api/v1/branches/{branchId}', {
    params: {
      path: { branchId }
    }
  });

  return response;
}
