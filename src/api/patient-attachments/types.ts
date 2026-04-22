import type { UseQueryOptions } from '@tanstack/react-query';

export interface PatientAttachment {
  id: string;
  patientId: string;
  organizationId: string;
  key: string;
  filename: string;
  contentType: string;
  size: number;
  thumbnailKey: string | null;
  notes: string | null;
  url: string | null;
  thumbnailUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PatientAttachmentListResponse {
  data: PatientAttachment[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export type PatientAttachmentResponse = PatientAttachment;

export interface CreatePatientAttachmentRequest {
  patientId: string;
  storageId: string;
  filename: string;
  contentType: string;
  size: number;
  notes?: string | null;
}

export type CreatePatientAttachmentResponse = PatientAttachment;

export interface UpdatePatientAttachmentRequest {
  notes?: string | null;
}

export type UpdatePatientAttachmentResponse = PatientAttachment;

export interface GetPatientAttachmentsQueryParams {
  patientId: string;
  page?: number;
  limit?: number;
}

export interface BulkDeletePatientAttachmentsRequest {
  patientId: string;
  attachmentIds: string[];
}

export interface BulkDeletePatientAttachmentsResponse {
  deletedCount: number;
}

export type PatientAttachmentsQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;
