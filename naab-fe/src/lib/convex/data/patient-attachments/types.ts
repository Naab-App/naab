import type { UnbrandConvexIds } from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

export type PatientAttachmentResponse = UnbrandConvexIds<
  FunctionReturnType<typeof api.patientAttachments.get>
>;

export type PatientAttachmentListResponse = UnbrandConvexIds<
  FunctionReturnType<typeof api.patientAttachments.listPageForPatient>
>;
export type PatientAttachmentListItem =
  PatientAttachmentListResponse['data'][number];
export type PatientAttachment = PatientAttachmentListItem;

export type PatientAttachmentCollectionResponse = UnbrandConvexIds<
  FunctionReturnType<typeof api.patientAttachments.listForPatient>
>;

export type GetPatientAttachmentsQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.patientAttachments.listPageForPatient>
>;
export type GetPatientAttachmentCollectionQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.patientAttachments.listForPatient>
>;

export type GeneratePatientAttachmentUploadUrlRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.patientAttachments.generateUploadUrl>
>;
export type GeneratePatientAttachmentUploadUrlResponse = UnbrandConvexIds<
  FunctionReturnType<typeof api.patientAttachments.generateUploadUrl>
>;

export type CreatePatientAttachmentRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.patientAttachments.confirmUpload>
>;
export type CreatePatientAttachmentResponse = UnbrandConvexIds<
  FunctionReturnType<typeof api.patientAttachments.confirmUpload>
>;
export interface CreatePatientAttachmentOptimisticInput {
  contentType?: string;
  size?: number;
  url?: string | null;
}
export type CreatePatientAttachmentMutationRequest =
  CreatePatientAttachmentRequest & {
    optimistic?: CreatePatientAttachmentOptimisticInput;
  };

export type UpdatePatientAttachmentRequest = Omit<
  UnbrandConvexIds<FunctionArgs<typeof api.patientAttachments.update>>,
  'attachmentId'
>;
export type UpdatePatientAttachmentResponse = UnbrandConvexIds<
  FunctionReturnType<typeof api.patientAttachments.update>
>;

export type DeletePatientAttachmentResponse = UnbrandConvexIds<
  FunctionReturnType<typeof api.patientAttachments.remove>
>;

export interface BulkDeletePatientAttachmentsRequest {
  attachmentIds: string[];
}

export interface BulkDeletePatientAttachmentsResponse {
  deletedAttachmentIds: string[];
  failedAttachmentIds: string[];
  succeededCount: number;
  failedCount: number;
}

export interface PatientAttachmentsQueryOptions {
  enabled?: boolean;
}
