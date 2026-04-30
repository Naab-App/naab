import type { paths } from '@/@types/generated/api';
import type { UseQueryOptions } from '@tanstack/react-query';

type ResponseContent<
  TResponses,
  TCode extends number | string
> = TCode extends keyof TResponses
  ? TResponses[TCode] extends {
      content: { 'application/json': infer TContent };
    }
    ? TContent
    : unknown
  : unknown;

type FallbackIfUnknown<TValue, TFallback> = unknown extends TValue
  ? TFallback
  : TValue;

export type ClinicListResponse =
  paths['/api/auth/organization/list']['get']['responses']['200']['content']['application/json'];

export type ClinicResponse =
  paths['/api/auth/organization/get-full-organization']['get']['responses']['200']['content']['application/json'];

export type CreateClinicRequest = NonNullable<
  paths['/api/auth/organization/create']['post']['requestBody']
>['content']['application/json'];
export type CreateClinicResponse =
  paths['/api/auth/organization/create']['post']['responses']['200']['content']['application/json'];

export type UpdateClinicRequest = NonNullable<
  paths['/api/auth/organization/update']['post']['requestBody']
>['content']['application/json'];
export type UpdateClinicResponse =
  paths['/api/auth/organization/update']['post']['responses']['200']['content']['application/json'];

export type DeleteClinicRequest = NonNullable<
  paths['/api/auth/organization/delete']['post']['requestBody']
>['content']['application/json'];
export type DeleteClinicResponse =
  paths['/api/auth/organization/delete']['post']['responses']['200']['content']['application/json'];

export type SwitchClinicRequest = NonNullable<
  paths['/api/auth/organization/set-active']['post']['requestBody']
>['content']['application/json'];
export type SwitchClinicResponse =
  paths['/api/auth/organization/set-active']['post']['responses']['200']['content']['application/json'];

export type GetActiveClinicResponse =
  paths['/api/auth/organization/get-full-organization']['get']['responses']['200']['content']['application/json'] & {
    branchesCount?: number;
    currency?: 'ILS' | 'USD';
  };

export type CreateCurrencyConversionRequest = NonNullable<
  paths['/api/v1/organizations/currency-conversions']['post']['requestBody']
>['content']['application/json'];

export type CurrencyConversionBatchResponse =
  paths['/api/v1/organizations/currency-conversions']['post']['responses']['201']['content']['application/json'];

export type GetCurrencyConversionResponse =
  paths['/api/v1/organizations/currency-conversions/{conversionId}']['get']['responses']['200']['content']['application/json'];

export type GetActiveCurrencyConversionResponse =
  CurrencyConversionBatchResponse | null;

export type InviteClinicMemberRequest = NonNullable<
  paths['/api/auth/organization/invite-member']['post']['requestBody']
>['content']['application/json'];
export type InviteClinicMemberResponse =
  paths['/api/auth/organization/invite-member']['post']['responses']['200']['content']['application/json'];

export interface InviteClinicMemberVariables extends InviteClinicMemberRequest {
  intendedRole: string;
}

export type CancelClinicInvitationRequest = NonNullable<
  paths['/api/auth/organization/cancel-invitation']['post']['requestBody']
>['content']['application/json'];
type CancelClinicInvitationResponses =
  paths['/api/auth/organization/cancel-invitation']['post']['responses'];
export type CancelClinicInvitationResponse = ResponseContent<
  CancelClinicInvitationResponses,
  200
>;

export type AcceptClinicInvitationRequest = NonNullable<
  paths['/api/auth/organization/accept-invitation']['post']['requestBody']
>['content']['application/json'];
export type AcceptClinicInvitationResponse =
  paths['/api/auth/organization/accept-invitation']['post']['responses']['200']['content']['application/json'];

export type RejectClinicInvitationRequest = NonNullable<
  paths['/api/auth/organization/reject-invitation']['post']['requestBody']
>['content']['application/json'];
export type RejectClinicInvitationResponse =
  paths['/api/auth/organization/reject-invitation']['post']['responses']['200']['content']['application/json'];

export type GetClinicInvitationQueryParams =
  paths['/api/auth/organization/get-invitation']['get']['parameters']['query'];
export type GetClinicInvitationResponse =
  paths['/api/auth/organization/get-invitation']['get']['responses']['200']['content']['application/json'];

type ListClinicInvitationsResponses =
  paths['/api/auth/organization/list-invitations']['get']['responses'];
export type ListClinicInvitationsResponse = ResponseContent<
  ListClinicInvitationsResponses,
  200
>;

export type GetActiveClinicMemberResponse =
  paths['/api/auth/organization/get-active-member']['get']['responses']['200']['content']['application/json'];

export type ListUserInvitationsResponse =
  paths['/api/auth/organization/list-user-invitations']['get']['responses']['200']['content']['application/json'];

type ListClinicMembersResponses =
  paths['/api/auth/organization/list-members']['get']['responses'];
export type ListClinicMembersResponse = ResponseContent<
  ListClinicMembersResponses,
  200
>;

export type RemoveClinicMemberRequest = NonNullable<
  paths['/api/auth/organization/remove-member']['post']['requestBody']
>['content']['application/json'];
export type RemoveClinicMemberResponse =
  paths['/api/auth/organization/remove-member']['post']['responses']['200']['content']['application/json'];

export type UpdateClinicMemberRoleRequest = NonNullable<
  paths['/api/auth/organization/update-member-role']['post']['requestBody']
>['content']['application/json'];
export type UpdateClinicMemberRoleResponse =
  paths['/api/auth/organization/update-member-role']['post']['responses']['200']['content']['application/json'];

export type LeaveClinicRequest = NonNullable<
  paths['/api/auth/organization/leave']['post']['requestBody']
>['content']['application/json'];
type LeaveClinicResponses =
  paths['/api/auth/organization/leave']['post']['responses'];
export type LeaveClinicResponse = ResponseContent<LeaveClinicResponses, 200>;

export type CheckClinicSlugRequest = NonNullable<
  paths['/api/auth/organization/check-slug']['post']['requestBody']
>['content']['application/json'];
type CheckClinicSlugResponses =
  paths['/api/auth/organization/check-slug']['post']['responses'];
export type CheckClinicSlugResponse = ResponseContent<
  CheckClinicSlugResponses,
  200
>;

export type HasClinicPermissionRequest = NonNullable<
  paths['/api/auth/organization/has-permission']['post']['requestBody']
>['content']['application/json'];
export type HasClinicPermissionResponse =
  paths['/api/auth/organization/has-permission']['post']['responses']['200']['content']['application/json'];

type GetActiveClinicMemberRoleResponses =
  paths['/api/auth/organization/get-active-member-role']['get']['responses'];
export type ClinicMemberRole = 'owner' | 'admin' | 'member';
export type GetActiveClinicMemberRoleResponse = FallbackIfUnknown<
  ResponseContent<GetActiveClinicMemberRoleResponses, 200>,
  { role?: ClinicMemberRole }
>;

export type ClinicsQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;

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

export interface RequestTransferOtpRequest {
  newOwnerId: string;
  password: string;
}

export interface RequestTransferOtpResponse {
  success: boolean;
  message: string;
}

export interface ConfirmTransferRequest {
  otp: string;
}

export interface ConfirmTransferResponse {
  success: boolean;
  message: string;
}
