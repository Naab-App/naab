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

export interface PendingDeletion {
  id: string;
  newOwnerEmail: string;
  status: 'pending' | 'completed' | 'cancelled';
  createdAt: string;
}

export interface PendingDeletionStatusResponse {
  hasPendingDeletion: boolean;
  pendingDeletion: PendingDeletion | null;
}

export interface InitiateAccountDeletionRequest {
  newOwnerEmail?: string;
  confirmEmail: string;
}

export interface InitiateAccountDeletionResponse {
  success: boolean;
  message: string;
  pendingDeletionId?: string;
  clinicsDeleted?: boolean;
}

export interface CancelAccountDeletionResponse {
  success: boolean;
  message: string;
}

export interface AcceptOwnershipTransferRequest {
  invitationId: string;
}

export interface AcceptOwnershipTransferResponse {
  success: boolean;
  message: string;
  organizationId: string;
}

export type AccountDeletionQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;
