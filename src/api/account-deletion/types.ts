import type { UseQueryOptions } from '@tanstack/react-query';

export interface OwnedClinic {
  id: string;
  name: string;
  slug: string;
}

export interface OwnedClinicsResponse {
  clinics: OwnedClinic[];
  isOwner: boolean;
}

export interface EligibleOwner {
  id: string;
  userId: string;
  name: string;
  email: string;
  image: string | null;
  organizationId: string;
  organizationName: string;
  role: string;
}

export interface EligibleOwnersResponse {
  owners: EligibleOwner[];
}

export interface InitiateAccountDeletionRequest {
  newOwnerId?: string;
  confirmEmail: string;
}

export interface InitiateAccountDeletionResponse {
  success: boolean;
  message: string;
  clinicsDeleted?: boolean;
  ownershipTransferred?: boolean;
}

export type AccountDeletionQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;
