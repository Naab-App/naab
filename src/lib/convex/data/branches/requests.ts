import { api as convexApi } from '@/lib/convex/api';
import { requireConvexClient } from '@/lib/convex/client';
import {
  toBranchCollectionRequestArgs,
  toBranchListRequestArgs,
  toBranchRequestArgs
} from '@/lib/convex/data/branches/queries';
import type {
  BranchCollectionResponse,
  BranchListResponse,
  BranchResponse,
  CreateBranchRequest,
  CreateBranchResponse,
  DeleteBranchResponse,
  GetBranchCollectionQueryParams,
  GetBranchesQueryParams,
  UpdateBranchRequest,
  UpdateBranchResponse
} from '@/lib/convex/data/branches/types';
import { castConvexArgs } from '@/lib/convex/ids';
import type { FunctionArgs } from 'convex/server';

async function getBranchesFn(
  params?: GetBranchesQueryParams
): Promise<BranchListResponse> {
  return await requireConvexClient().query(
    convexApi.branches.listPage,
    toBranchListRequestArgs(params)
  );
}

async function getBranchCollectionFn(
  params?: GetBranchCollectionQueryParams
): Promise<BranchCollectionResponse> {
  return await requireConvexClient().query(
    convexApi.branches.list,
    toBranchCollectionRequestArgs(params)
  );
}

async function getBranchFn(branchId: string): Promise<BranchResponse> {
  return await requireConvexClient().query(
    convexApi.branches.get,
    toBranchRequestArgs(branchId)
  );
}

async function createBranchFn(
  body: CreateBranchRequest
): Promise<CreateBranchResponse> {
  return await requireConvexClient().mutation(
    convexApi.branches.create,
    castConvexArgs<FunctionArgs<typeof convexApi.branches.create>>(body)
  );
}

async function updateBranchFn(
  branchId: string,
  body: UpdateBranchRequest
): Promise<UpdateBranchResponse> {
  return await requireConvexClient().mutation(
    convexApi.branches.update,
    castConvexArgs<FunctionArgs<typeof convexApi.branches.update>>({
      branchId,
      ...body
    })
  );
}

async function deleteBranchFn(branchId: string): Promise<DeleteBranchResponse> {
  return await requireConvexClient().mutation(
    convexApi.branches.remove,
    castConvexArgs<FunctionArgs<typeof convexApi.branches.remove>>({
      branchId
    })
  );
}

export const functions = {
  getBranches: getBranchesFn,
  getBranchCollection: getBranchCollectionFn,
  getBranch: getBranchFn,
  createBranch: createBranchFn,
  updateBranch: updateBranchFn,
  deleteBranch: deleteBranchFn
};

export {
  createBranchFn,
  deleteBranchFn,
  getBranchCollectionFn,
  getBranchFn,
  getBranchesFn,
  updateBranchFn
};
