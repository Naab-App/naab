import type { UnbrandConvexIds } from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

export type FamilyResponse = FunctionReturnType<typeof api.families.get>;
export type FamilyMember = NonNullable<FamilyResponse['members']>[number];
export type FamilyStats = FamilyResponse['stats'];

export type FamilyListResponse = FunctionReturnType<typeof api.families.list>;
export type FamilyListItem = FamilyListResponse['data'][number];

export type CreateFamilyRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.families.create>
>;
export type CreateFamilyResponse = FunctionReturnType<
  typeof api.families.create
>;

export type UpdateFamilyRequest = Omit<
  UnbrandConvexIds<FunctionArgs<typeof api.families.update>>,
  'familyId'
>;
export type UpdateFamilyResponse = FunctionReturnType<
  typeof api.families.update
>;

export type ManageFamilyMembersRequest = Omit<
  UnbrandConvexIds<FunctionArgs<typeof api.families.manageMembers>>,
  'familyId'
>;
export type ManageFamilyMembersResponse = FunctionReturnType<
  typeof api.families.manageMembers
>;

export type RemoveFamilyMemberRequest = Omit<
  UnbrandConvexIds<FunctionArgs<typeof api.families.removeMember>>,
  'familyId'
>;
export type RemoveFamilyMemberResponse = FunctionReturnType<
  typeof api.families.removeMember
>;

export type DeleteFamilyResponse = FunctionReturnType<
  typeof api.families.remove
>;

export type GetFamiliesQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.families.list>
>;
export type FamilySortBy = NonNullable<GetFamiliesQueryParams['sortBy']>;

export interface FamiliesQueryOptions {
  enabled?: boolean;
}
