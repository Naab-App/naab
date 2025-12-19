import type { paths } from '@/@types/generated/api';
import type { UseQueryOptions } from '@tanstack/react-query';

/**
 * NOTE: In this project, FE “clinics” map to auth “organizations”.
 * The OpenAPI spec exposes these under `/api/auth/organization/*`.
 */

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
  paths['/api/auth/organization/get-full-organization']['get']['responses']['200']['content']['application/json'];

// --- Organization members & invitations (still part of “clinics” in FE) ---

export type InviteClinicMemberRequest = NonNullable<
  paths['/api/auth/organization/invite-member']['post']['requestBody']
>['content']['application/json'];
export type InviteClinicMemberResponse =
  paths['/api/auth/organization/invite-member']['post']['responses']['200']['content']['application/json'];

export type CancelClinicInvitationRequest = NonNullable<
  paths['/api/auth/organization/cancel-invitation']['post']['requestBody']
>['content']['application/json'];
type CancelClinicInvitationResponses =
  paths['/api/auth/organization/cancel-invitation']['post']['responses'];
export type CancelClinicInvitationResponse =
  200 extends keyof CancelClinicInvitationResponses
    ? CancelClinicInvitationResponses[200]['content']['application/json']
    : unknown;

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
export type ListClinicInvitationsResponse =
  200 extends keyof ListClinicInvitationsResponses
    ? ListClinicInvitationsResponses[200]['content']['application/json']
    : unknown;

export type GetActiveClinicMemberResponse =
  paths['/api/auth/organization/get-active-member']['get']['responses']['200']['content']['application/json'];

export type ListUserInvitationsResponse =
  paths['/api/auth/organization/list-user-invitations']['get']['responses']['200']['content']['application/json'];

type ListClinicMembersResponses =
  paths['/api/auth/organization/list-members']['get']['responses'];
export type ListClinicMembersResponse =
  200 extends keyof ListClinicMembersResponses
    ? ListClinicMembersResponses[200]['content']['application/json']
    : unknown;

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
export type LeaveClinicResponse =
  200 extends keyof LeaveClinicResponses
    ? LeaveClinicResponses[200]['content']['application/json']
    : unknown;

export type CheckClinicSlugRequest = NonNullable<
  paths['/api/auth/organization/check-slug']['post']['requestBody']
>['content']['application/json'];
type CheckClinicSlugResponses =
  paths['/api/auth/organization/check-slug']['post']['responses'];
export type CheckClinicSlugResponse =
  200 extends keyof CheckClinicSlugResponses
    ? CheckClinicSlugResponses[200]['content']['application/json']
    : unknown;

export type HasClinicPermissionRequest = NonNullable<
  paths['/api/auth/organization/has-permission']['post']['requestBody']
>['content']['application/json'];
export type HasClinicPermissionResponse =
  paths['/api/auth/organization/has-permission']['post']['responses']['200']['content']['application/json'];

type GetActiveClinicMemberRoleResponses =
  paths['/api/auth/organization/get-active-member-role']['get']['responses'];
export type GetActiveClinicMemberRoleResponse =
  200 extends keyof GetActiveClinicMemberRoleResponses
    ? GetActiveClinicMemberRoleResponses[200]['content']['application/json']
    : unknown;

export type ClinicsQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;
