import type { ConvexClinicSelectionItem } from '@/lib/convex/api';
import type { LegacyDataHookOptions } from './legacy-query-options';

export type ClinicListResponse = ConvexClinicSelectionItem[];

/** Active org payload (cache + detail views; shape is a superset of Convex clinic fields). */
export interface ClinicResponse {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  currency?: 'ILS' | 'USD';
  branchesCount?: number;
  branches?: Array<{
    id: string;
    name: string;
    code: string;
    isMain?: boolean;
  }>;
  [key: string]: unknown;
}

export interface CreateClinicRequest {
  name: string;
  slug: string;
  logo?: string;
}

export interface CreateClinicResponse {
  clinicId: string;
}

export interface UpdateClinicRequest {
  data: {
    name?: string;
    logo?: string | null;
  };
}

export interface UpdateClinicResponse {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  role: string | null;
}

export interface DeleteClinicRequest {
  organizationId: string;
}

export interface DeleteClinicResponse {
  success: boolean;
}

export interface SwitchClinicRequest {
  organizationId: string;
}

export interface SwitchClinicResponse {
  activeOrganization: {
    id: string;
    name: string;
    slug: string;
    logo: string | null;
  };
}

export type GetActiveClinicResponse = ClinicResponse;

export interface CreateCurrencyConversionRequest {
  targetCurrency: 'ILS' | 'USD';
  rate: string;
  note?: string;
  idempotencyKey?: string;
}

export interface CurrencyConversionBatchResponse {
  id: string;
  organizationId: string;
  fromCurrency: string;
  toCurrency: string;
  rate: string;
  status: string;
  requestedAt: string;
  startedAt: string | null;
  completedAt: string | null;
  errorMessage: string | null;
  affectedRowCounts: Record<string, number> | null;
  note: string | null;
}

export type GetCurrencyConversionResponse = CurrencyConversionBatchResponse;
export type GetActiveCurrencyConversionResponse =
  CurrencyConversionBatchResponse | null;

export interface CancelClinicInvitationRequest {
  invitationId: string;
}

export type CancelClinicInvitationResponse = unknown;

export type ListClinicInvitationsResponse = unknown;

export interface GetActiveClinicMemberResponse {
  id: string;
  userId: string;
  role: string;
  user: { id: string; name: string; email: string; image: string | null };
}

export type ListUserInvitationsResponse = unknown;

export interface LeaveClinicRequest {
  organizationId: string;
}

export interface LeaveClinicResponse {
  success: boolean;
  clinicId: string;
  memberId: string;
}

export interface CheckClinicSlugRequest {
  slug: string;
}

export interface CheckClinicSlugResponse {
  available: boolean;
  slug: string;
}

export interface HasClinicPermissionRequest {
  permission: string;
}

export interface HasClinicPermissionResponse {
  hasPermission: boolean;
}

export type ClinicMemberRole = 'owner' | 'admin' | 'member';

export interface GetActiveClinicMemberRoleResponse {
  role?: ClinicMemberRole;
}

export type ClinicsQueryOptions<TData> = LegacyDataHookOptions<TData>;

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

export interface StaffMemberUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
}

export interface StaffMember {
  id: string;
  userId: string;
  role: string;
  createdAt: string;
  user: StaffMemberUser;
}

export interface StaffInvitation {
  id: string;
  email: string;
  role: string;
  status: string;
  expiresAt: string;
  organizationId: string;
  inviterId: string;
}

export interface StaffPaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ListClinicStaffResponse {
  members: StaffMember[];
  invitations: StaffInvitation[];
  meta?: StaffPaginationMeta;
}

export type StaffSortBy =
  | 'commissionRate'
  | 'createdAt'
  | 'email'
  | 'name'
  | 'role';
export type SortOrder = 'asc' | 'desc';

export interface ListClinicStaffParams {
  search?: string;
  filter?: string;
  role?: string;
  page?: number;
  limit?: number;
  sortBy?: StaffSortBy;
  sortOrder?: SortOrder;
}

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

export interface EligibleOwner {
  id: string;
  userId: string;
  name: string;
  email: string;
  image: string | null;
  role: string;
}

export interface EligibleOwnersResponse {
  owners: EligibleOwner[];
}

export interface TransferClinicOwnershipRequest {
  newOwnerId: string;
  password: string;
}

export interface TransferClinicOwnershipResponse {
  success: true;
  message: string;
}
