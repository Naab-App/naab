import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import type {
  BranchListResponse,
  BranchResponse,
  CreateBranchRequest,
  CreateBranchResponse,
  GetBranchesQueryParams,
  UpdateBranchRequest,
  UpdateBranchResponse
} from '../common/api-types';

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

export function toConvexBranchListArgs(params?: GetBranchesQueryParams) {
  if (!params) {
    return {};
  }

  return {
    page: params.page,
    limit: params.limit,
    search: params.search,
    filter: params.filter,
    sortBy: params.sortBy,
    sortOrder: params.sortOrder,
    isActive: params.isActive,
    isMain: params.isMain
  };
}

async function getBranchesFn(
  params?: GetBranchesQueryParams
): Promise<BranchListResponse> {
  return (await requireConvexClient().query(
    convexApi.branches.listPage,
    toConvexBranchListArgs(params)
  )) as BranchListResponse;
}

async function getBranchFn(branchId: string): Promise<BranchResponse> {
  return (await requireConvexClient().query(convexApi.branches.get, {
    branchId
  })) as BranchResponse;
}

async function createBranchFn(
  body: CreateBranchRequest
): Promise<CreateBranchResponse> {
  return (await requireConvexClient().mutation(
    convexApi.branches.create,
    body
  )) as CreateBranchResponse;
}

async function updateBranchFn(
  branchId: string,
  body: UpdateBranchRequest
): Promise<UpdateBranchResponse> {
  return (await requireConvexClient().mutation(convexApi.branches.update, {
    branchId,
    ...body
  })) as UpdateBranchResponse;
}

async function deleteBranchFn(branchId: string) {
  return await requireConvexClient().mutation(convexApi.branches.remove, {
    branchId
  });
}

export const functions = {
  getBranches: getBranchesFn,
  getBranch: getBranchFn,
  createBranch: createBranchFn,
  updateBranch: updateBranchFn,
  deleteBranch: deleteBranchFn
};

export {
  createBranchFn,
  deleteBranchFn,
  getBranchFn,
  getBranchesFn,
  updateBranchFn
};
