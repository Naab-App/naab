import { apiClient } from '../openapi-instance';
import type {
  AcceptClinicInvitationRequest,
  AcceptClinicInvitationResponse,
  CancelClinicInvitationRequest,
  CancelClinicInvitationResponse,
  CheckClinicSlugRequest,
  CheckClinicSlugResponse,
  ClinicListWithOwnerResponse,
  ConfirmTransferRequest,
  ConfirmTransferResponse,
  CreateClinicRequest,
  CreateClinicResponse,
  CreateCurrencyConversionRequest,
  CurrencyConversionBatchResponse,
  DeleteClinicRequest,
  DeleteClinicResponse,
  EligibleOwnersResponse,
  GetActiveClinicMemberResponse,
  GetActiveClinicMemberRoleResponse,
  GetActiveClinicResponse,
  GetActiveCurrencyConversionResponse,
  GetClinicInvitationQueryParams,
  GetClinicInvitationResponse,
  HasClinicPermissionRequest,
  HasClinicPermissionResponse,
  InviteByCodeRequest,
  InviteByCodeResponse,
  InviteClinicMemberRequest,
  InviteClinicMemberResponse,
  LeaveClinicRequest,
  LeaveClinicResponse,
  ListClinicInvitationsResponse,
  ListClinicMembersResponse,
  ListClinicStaffParams,
  ListClinicStaffResponse,
  ListUserInvitationsResponse,
  RejectClinicInvitationRequest,
  RejectClinicInvitationResponse,
  RemoveClinicMemberRequest,
  RemoveClinicMemberResponse,
  RequestTransferOtpRequest,
  RequestTransferOtpResponse,
  SwitchClinicRequest,
  SwitchClinicResponse,
  UpdateClinicMemberRoleRequest,
  UpdateClinicMemberRoleResponse,
  UpdateClinicRequest,
  UpdateClinicResponse
} from './types';

export async function getClinicsFn() {
  const response = await apiClient.GET('/api/auth/organization/list');

  if (response.data === undefined) {
    throw new Error('No data returned from get clinics');
  }

  return response.data;
}

export async function getClinicsWithOwnerFn(): Promise<ClinicListWithOwnerResponse> {
  const response = await apiClient.GET('/api/v1/organizations');

  if (response.data === undefined) {
    throw new Error('No data returned from get clinics with owner');
  }

  return response.data as ClinicListWithOwnerResponse;
}

export async function createClinicFn(body: CreateClinicRequest) {
  const response = await apiClient.POST('/api/auth/organization/create', {
    body
  });

  if (response.data === undefined) {
    throw new Error('No data returned from create clinic');
  }

  return response.data as CreateClinicResponse;
}

export async function updateClinicFn(body: UpdateClinicRequest) {
  const response = await apiClient.POST('/api/auth/organization/update', {
    body
  });

  if (response.data === undefined) {
    throw new Error('No data returned from update clinic');
  }

  return response.data as UpdateClinicResponse;
}

export async function deleteClinicFn(organizationId: string) {
  const body: DeleteClinicRequest = { organizationId };
  const response = await apiClient.POST('/api/auth/organization/delete', {
    body
  });

  if (response.data === undefined) {
    throw new Error('No data returned from delete clinic');
  }

  return response.data as DeleteClinicResponse;
}

export async function switchClinicFn(body: SwitchClinicRequest) {
  const response = await apiClient.POST('/api/auth/organization/set-active', {
    body
  });

  if (response.data === undefined) {
    throw new Error('No data returned from switch clinic');
  }

  return response.data as SwitchClinicResponse;
}

export async function getActiveClinicFn() {
  const response = await apiClient.GET(
    '/api/auth/organization/get-full-organization'
  );

  if (response.data === undefined) {
    throw new Error('No data returned from get active clinic');
  }

  return response.data as GetActiveClinicResponse;
}

export async function inviteClinicMemberFn(body: InviteClinicMemberRequest) {
  const response = await apiClient.POST(
    '/api/auth/organization/invite-member',
    {
      body
    }
  );

  if (response.data === undefined) {
    throw new Error('No data returned from invite clinic member');
  }

  return response.data as InviteClinicMemberResponse;
}

export async function cancelClinicInvitationFn(
  body: CancelClinicInvitationRequest
) {
  const response = await apiClient.POST(
    '/api/auth/organization/cancel-invitation',
    {
      body
    }
  );

  return response.data as CancelClinicInvitationResponse;
}

export async function acceptClinicInvitationFn(
  body: AcceptClinicInvitationRequest
) {
  const response = await apiClient.POST(
    '/api/auth/organization/accept-invitation',
    {
      body
    }
  );

  if (response.data === undefined) {
    throw new Error('No data returned from accept clinic invitation');
  }

  return response.data as AcceptClinicInvitationResponse;
}

export async function rejectClinicInvitationFn(
  body: RejectClinicInvitationRequest
) {
  const response = await apiClient.POST(
    '/api/auth/organization/reject-invitation',
    {
      body
    }
  );

  if (response.data === undefined) {
    throw new Error('No data returned from reject clinic invitation');
  }

  return response.data as RejectClinicInvitationResponse;
}

export async function getClinicInvitationFn(
  params?: GetClinicInvitationQueryParams
) {
  const response = await apiClient.GET(
    '/api/auth/organization/get-invitation',
    {
      params: { query: params }
    }
  );

  if (response.data === undefined) {
    throw new Error('No data returned from get clinic invitation');
  }

  return response.data as GetClinicInvitationResponse;
}

export async function listClinicInvitationsFn() {
  const response = await apiClient.GET(
    '/api/auth/organization/list-invitations'
  );

  return response.data as ListClinicInvitationsResponse;
}

export async function getActiveClinicMemberFn() {
  const response = await apiClient.GET(
    '/api/auth/organization/get-active-member'
  );

  if (response.data === undefined) {
    throw new Error('No data returned from get active clinic member');
  }

  return response.data as GetActiveClinicMemberResponse;
}

export async function getActiveClinicMemberRoleFn() {
  const response = await apiClient.GET(
    '/api/auth/organization/get-active-member-role'
  );

  return (response.data ?? {}) as GetActiveClinicMemberRoleResponse;
}

export async function listUserInvitationsFn() {
  const response = await apiClient.GET(
    '/api/auth/organization/list-user-invitations'
  );

  if (response.data === undefined) {
    throw new Error('No data returned from list user invitations');
  }

  return response.data as ListUserInvitationsResponse;
}

export async function listClinicMembersFn() {
  const response = await apiClient.GET('/api/auth/organization/list-members');

  return response.data as ListClinicMembersResponse;
}

export async function listClinicStaffFn(params?: ListClinicStaffParams) {
  const response = await apiClient.GET('/api/v1/organizations/staff', {
    params: { query: params }
  });

  return (response.data ?? {}) as ListClinicStaffResponse;
}

export async function removeClinicMemberFn(body: RemoveClinicMemberRequest) {
  const response = await apiClient.POST(
    '/api/auth/organization/remove-member',
    {
      body
    }
  );

  if (response.data === undefined) {
    throw new Error('No data returned from remove clinic member');
  }

  return response.data as RemoveClinicMemberResponse;
}

export async function updateClinicMemberRoleFn(
  body: UpdateClinicMemberRoleRequest
) {
  const response = await apiClient.POST(
    '/api/auth/organization/update-member-role',
    {
      body
    }
  );

  if (response.data === undefined) {
    throw new Error('No data returned from update clinic member role');
  }

  return response.data as UpdateClinicMemberRoleResponse;
}

export async function leaveClinicFn(body: LeaveClinicRequest) {
  const response = await apiClient.POST('/api/auth/organization/leave', {
    body
  });

  return response.data as LeaveClinicResponse;
}

export async function checkClinicSlugFn(body: CheckClinicSlugRequest) {
  const response = await apiClient.POST('/api/auth/organization/check-slug', {
    body
  });

  return response.data as CheckClinicSlugResponse;
}

export async function hasClinicPermissionFn(body?: HasClinicPermissionRequest) {
  const response = await apiClient.POST(
    '/api/auth/organization/has-permission',
    {
      body
    }
  );

  if (response.data === undefined) {
    throw new Error('No data returned from has clinic permission');
  }

  return response.data as HasClinicPermissionResponse;
}

export async function deleteStaffMemberFn(
  organizationId: string,
  memberId: string
) {
  const response = await apiClient.DELETE(
    '/api/v1/organizations/{organizationId}/members/{memberId}',
    {
      params: { path: { organizationId, memberId } }
    }
  );

  return response;
}

export async function inviteByCodeFn(
  body: InviteByCodeRequest
): Promise<InviteByCodeResponse> {
  const response = await (
    apiClient as {
      POST: (
        path: string,
        options: { body: InviteByCodeRequest }
      ) => Promise<{ data?: InviteByCodeResponse }>;
    }
  ).POST('/api/v1/organizations/invite-by-code', { body });

  if (response.data === undefined) {
    throw new Error('No data returned from invite by code');
  }

  return response.data;
}

export async function getEligibleOwnersFn(): Promise<EligibleOwnersResponse> {
  const response = await apiClient.GET(
    '/api/v1/organizations/transfer-ownership/eligible-owners'
  );

  if (response.data === undefined) {
    throw new Error('No data returned from get eligible owners');
  }

  return response.data as EligibleOwnersResponse;
}

export async function requestTransferOtpFn(
  body: RequestTransferOtpRequest
): Promise<RequestTransferOtpResponse> {
  const response = await apiClient.POST(
    '/api/v1/organizations/transfer-ownership/request-otp',
    { body }
  );

  if (response.data === undefined) {
    throw new Error('No data returned from request transfer OTP');
  }

  return response.data as RequestTransferOtpResponse;
}

export async function confirmTransferFn(
  body: ConfirmTransferRequest
): Promise<ConfirmTransferResponse> {
  const response = await apiClient.POST(
    '/api/v1/organizations/transfer-ownership/confirm',
    { body }
  );

  if (response.data === undefined) {
    throw new Error('No data returned from confirm transfer');
  }

  return response.data as ConfirmTransferResponse;
}

export async function createCurrencyConversionFn(
  body: CreateCurrencyConversionRequest
): Promise<CurrencyConversionBatchResponse> {
  const response = await apiClient.POST(
    '/api/v1/organizations/currency-conversions',
    { body }
  );

  if (response.data === undefined) {
    throw new Error('No data returned from create currency conversion');
  }

  return response.data as CurrencyConversionBatchResponse;
}

export async function getCurrencyConversionFn(
  conversionId: string
): Promise<CurrencyConversionBatchResponse> {
  const response = await apiClient.GET(
    '/api/v1/organizations/currency-conversions/{conversionId}',
    { params: { path: { conversionId } } }
  );

  if (response.data === undefined) {
    throw new Error('No data returned from get currency conversion');
  }

  return response.data as CurrencyConversionBatchResponse;
}

export async function getActiveCurrencyConversionFn(): Promise<GetActiveCurrencyConversionResponse> {
  const response = await (
    apiClient as {
      GET: (
        path: string
      ) => Promise<{ data?: GetActiveCurrencyConversionResponse }>;
    }
  ).GET('/api/v1/organizations/currency-conversions/active');

  return response.data ?? null;
}

export const functions = {
  getClinics: getClinicsFn,
  getClinicsWithOwner: getClinicsWithOwnerFn,
  createClinic: createClinicFn,
  updateClinic: updateClinicFn,
  deleteClinic: deleteClinicFn,
  switchClinic: switchClinicFn,
  getActiveClinic: getActiveClinicFn,
  inviteClinicMember: inviteClinicMemberFn,
  cancelClinicInvitation: cancelClinicInvitationFn,
  acceptClinicInvitation: acceptClinicInvitationFn,
  rejectClinicInvitation: rejectClinicInvitationFn,
  getClinicInvitation: getClinicInvitationFn,
  listClinicInvitations: listClinicInvitationsFn,
  getActiveClinicMember: getActiveClinicMemberFn,
  getActiveClinicMemberRole: getActiveClinicMemberRoleFn,
  listUserInvitations: listUserInvitationsFn,
  listClinicMembers: listClinicMembersFn,
  listClinicStaff: listClinicStaffFn,
  removeClinicMember: removeClinicMemberFn,
  updateClinicMemberRole: updateClinicMemberRoleFn,
  leaveClinic: leaveClinicFn,
  checkClinicSlug: checkClinicSlugFn,
  hasClinicPermission: hasClinicPermissionFn,
  deleteStaffMember: deleteStaffMemberFn,
  inviteByCode: inviteByCodeFn,
  getEligibleOwners: getEligibleOwnersFn,
  requestTransferOtp: requestTransferOtpFn,
  confirmTransfer: confirmTransferFn,
  createCurrencyConversion: createCurrencyConversionFn,
  getCurrencyConversion: getCurrencyConversionFn,
  getActiveCurrencyConversion: getActiveCurrencyConversionFn
};
