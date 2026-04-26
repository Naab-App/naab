import type { BranchCollectionResponse } from '@/lib/convex/data/branches';
import type { UnbrandConvexIds } from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

export type ClinicListResponse = FunctionReturnType<
  typeof api.clinics.listForSelection
>;
export type ClinicSelectionItem = ClinicListResponse[number];
export type ActiveClinicResponse = FunctionReturnType<
  typeof api.clinics.getActive
>;
export type ClinicDetailResponse = FunctionReturnType<typeof api.clinics.get>;

export type CreateClinicRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.clinics.create>
>;
export type CreateClinicResponse = FunctionReturnType<
  typeof api.clinics.create
>;

export type SetActiveClinicRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.clinics.setActive>
>;
export type SetActiveClinicResponse = FunctionReturnType<
  typeof api.clinics.setActive
>;
export type ClearActiveClinicResponse = FunctionReturnType<
  typeof api.clinics.clearActive
>;

export interface SwitchClinicRequest {
  organizationId: string;
}

export interface SwitchClinicResponse {
  activeOrganization: NonNullable<ActiveClinicResponse>;
}

export type UpdateClinicRequest = Omit<
  UnbrandConvexIds<FunctionArgs<typeof api.settings.updateClinicProfile>>,
  'clinicId'
>;
export type UpdateClinicResponse = FunctionReturnType<
  typeof api.settings.updateClinicProfile
>;

export interface DeleteClinicResponse {
  success: boolean;
}

export type LeaveClinicRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.clinics.leave>
>;
export type LeaveClinicResponse = FunctionReturnType<typeof api.clinics.leave>;

export type CheckClinicSlugRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.clinics.checkSlug>
>;
export type CheckClinicSlugResponse = FunctionReturnType<
  typeof api.clinics.checkSlug
>;

export type TransferClinicOwnershipRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.clinics.transferOwnership>
>;
export type TransferClinicOwnershipResponse = FunctionReturnType<
  typeof api.clinics.transferOwnership
>;

export type UserInvitationsResponse = FunctionReturnType<
  typeof api.invitations.listMine
>;

export type EligibleOwnersResponse = FunctionReturnType<
  typeof api.accountDeletion.getEligibleOwners
>;
export type EligibleOwner = EligibleOwnersResponse['owners'][number];

export type ClinicBranchesResponse = BranchCollectionResponse;
export type ClinicBranch = ClinicBranchesResponse[number];

export interface ClinicResponse {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  branchesCount?: number;
  branches?: Array<{
    id: string;
    name: string;
    code: string;
    isMain?: boolean;
  }>;
}

export type GetActiveClinicResponse = ClinicResponse;

export interface ClinicWithOwner {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  ownerName: string | null;
  createdAt: string;
  hasAccess: boolean;
  isTrialExpired: boolean;
}

export type ClinicListWithOwnerResponse = ClinicWithOwner[];

export interface InviteByCodeRequest {
  invitationCode: string;
  role: string;
  organizationId: string;
  teamId?: string;
}

export interface InviteByCodeResponse {
  id: string;
  email: string;
  organizationId: string;
  role: string;
  status: string;
  expiresAt: string;
}

export type ClinicSetupMembershipStatus = ClinicSelectionItem['status'];
export type ClinicSetupSelectionItem = ClinicSelectionItem;
export type ActiveClinicSetupItem = ActiveClinicResponse;
export type CreateClinicSetupRequest = CreateClinicRequest;
export type CreateClinicSetupResponse = CreateClinicResponse;
export type SetActiveClinicSetupRequest = SetActiveClinicRequest;
export type SetActiveClinicSetupResponse = SetActiveClinicResponse;

export interface ClinicsQueryOptions {
  enabled?: boolean;
  staleWhileRevalidate?: boolean;
}
