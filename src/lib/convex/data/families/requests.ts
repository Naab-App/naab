import { api as convexApi } from '@/lib/convex/api';
import { requireConvexClient } from '@/lib/convex/client';
import { toFamilyListRequestArgs, toFamilyRequestArgs } from './queries';
import type {
  FamilyListResponse,
  FamilyResponse,
  GetFamiliesQueryParams
} from './types';

async function getFamilyFn(familyId: string): Promise<FamilyResponse> {
  return await requireConvexClient().query(
    convexApi.families.get,
    toFamilyRequestArgs(familyId)
  );
}

async function getFamiliesFn(
  params?: GetFamiliesQueryParams
): Promise<FamilyListResponse> {
  return await requireConvexClient().query(
    convexApi.families.list,
    toFamilyListRequestArgs(params)
  );
}

export const functions = {
  getFamily: getFamilyFn,
  getFamilies: getFamiliesFn
};

export { getFamiliesFn, getFamilyFn };
