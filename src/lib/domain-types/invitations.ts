export interface PendingInvitationClinic {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
}

export interface PendingInvitationInviter {
  id: string;
  name: string | null;
  email: string | null;
}

export interface PendingInvitationItem {
  memberId: string;
  clinic: PendingInvitationClinic;
  role: string | null;
  invitedAt: number;
  invitedBy: PendingInvitationInviter | null;
}

export interface AcceptInvitationRequest {
  clinicId: string;
}

export interface AcceptInvitationResponse {
  memberId: string;
  clinicId: string;
}

export interface RejectInvitationRequest {
  clinicId: string;
}

export interface RejectInvitationResponse {
  memberId: string;
}
