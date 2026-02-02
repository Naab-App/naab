import { ensureData } from '@/api/common';
import { apiClient } from '@/api/openapi-instance';

import type {
  CreateBranchRequest,
  CreateBranchResponse,
  GetBranchesQueryParams,
  UpdateBranchRequest,
  UpdateBranchResponse
} from './types';

async function getBranchesFn(params?: GetBranchesQueryParams) {
  const response = await apiClient.GET('/api/v1/branches', {
    params: {
      query: params
    }
  });

  return ensureData(response.data, '/api/v1/branches');
}

async function getBranchFn(branchId: string) {
  const response = await apiClient.GET('/api/v1/branches/{branchId}', {
    params: {
      path: { branchId }
    }
  });

  return ensureData(response.data, `/api/v1/branches/${branchId}`);
}

async function createBranchFn(body: CreateBranchRequest) {
  const response = await apiClient.POST('/api/v1/branches', { body });

  return ensureData(response.data, '/api/v1/branches') as CreateBranchResponse;
}

async function updateBranchFn(
  branchId: string,
  body: UpdateBranchRequest
) {
  const response = await apiClient.PATCH('/api/v1/branches/{branchId}', {
    params: {
      path: { branchId }
    },
    body
  });

  return ensureData(
    response.data,
    `/api/v1/branches/${branchId}`
  ) as UpdateBranchResponse;
}

async function deleteBranchFn(branchId: string) {
  const response = await apiClient.DELETE('/api/v1/branches/{branchId}', {
    params: {
      path: { branchId }
    }
  });

  return response;
}

export const functions = {
  getBranches: getBranchesFn,
  getBranch: getBranchFn,
  createBranch: createBranchFn,
  updateBranch: updateBranchFn,
  deleteBranch: deleteBranchFn
};

export { getBranchesFn, getBranchFn, createBranchFn, updateBranchFn, deleteBranchFn };
