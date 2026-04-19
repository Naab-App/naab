export type ClinicMemberStatus = 'pending' | 'active';

export interface ClinicMemberUser {
  _id: string;
  name?: string;
  email?: string;
  image?: string;
  firstName?: string;
  lastName?: string;
}

export interface ClinicMemberOverride {
  id: string;
  permission: string;
  effect: 'grant' | 'revoke';
}

export interface ClinicMemberRow {
  memberId: string;
  userId: string;
  user: ClinicMemberUser | null;
  roleId: string;
  role: string | null;
  status: ClinicMemberStatus;
  invitedBy: string | null;
  invitedAt: number | null;
  acceptedAt: number | null;
  joinedAt: number;
  dentistId: string | null;
  commissionRate: number | null;
  overrides: ClinicMemberOverride[];
}

export interface InviteClinicMemberRequest {
  clinicId: string;
  email: string;
  roleId: string;
}

export interface InviteClinicMemberResponse {
  memberId: string;
  userId: string;
}

export interface CancelClinicMemberInviteRequest {
  clinicId: string;
  memberId: string;
}

export interface CancelClinicMemberInviteResponse {
  memberId: string;
}
