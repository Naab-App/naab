export type ClinicSetupMembershipStatus = 'pending' | 'active';

export interface ClinicSetupSelectionItem {
  id: string;
  memberId: string;
  name: string;
  slug: string;
  logo: string | null;
  role: string | null;
  status: ClinicSetupMembershipStatus;
  isActive: boolean;
}

export interface ActiveClinicSetupItem {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  role: string | null;
}

export interface CreateClinicSetupRequest {
  name: string;
  slug: string;
  logo?: string;
}

export interface CreateClinicSetupResponse {
  clinicId: string;
}

export interface SetActiveClinicSetupRequest {
  clinicId: string;
}

export interface SetActiveClinicSetupResponse {
  clinicId: string;
}
