import { apiClient } from '../openapi-instance';
import type {
  BulkDeletePatientAttachmentsRequest,
  BulkDeletePatientAttachmentsResponse,
  CreatePatientAttachmentRequest,
  CreatePatientAttachmentResponse,
  GetPatientAttachmentsQueryParams,
  PatientAttachmentListResponse,
  PatientAttachmentResponse,
  UpdatePatientAttachmentRequest,
  UpdatePatientAttachmentResponse
} from './types';

async function getPatientAttachmentsFn(
  params: GetPatientAttachmentsQueryParams
): Promise<PatientAttachmentListResponse> {
  const response = await apiClient.GET('/api/v1/patient-attachments', {
    params: {
      query: params
    }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from get patient attachments');
  }

  return response.data;
}

async function getPatientAttachmentFn(
  attachmentId: string
): Promise<PatientAttachmentResponse> {
  const response = await apiClient.GET(
    '/api/v1/patient-attachments/{attachmentId}',
    {
      params: { path: { attachmentId } }
    }
  );

  if (response.data === undefined) {
    throw new Error('No data returned from get patient attachment');
  }

  return response.data;
}

async function createPatientAttachmentFn(
  body: CreatePatientAttachmentRequest
): Promise<CreatePatientAttachmentResponse> {
  const response = await apiClient.POST('/api/v1/patient-attachments', {
    body
  });

  if (response.data === undefined) {
    throw new Error('No data returned from create patient attachment');
  }

  return response.data;
}

async function updatePatientAttachmentFn(
  attachmentId: string,
  body: UpdatePatientAttachmentRequest
): Promise<UpdatePatientAttachmentResponse> {
  const response = await apiClient.PATCH(
    '/api/v1/patient-attachments/{attachmentId}',
    {
      params: { path: { attachmentId } },
      body
    }
  );

  if (response.data === undefined) {
    throw new Error('No data returned from update patient attachment');
  }

  return response.data;
}

async function deletePatientAttachmentFn(attachmentId: string): Promise<void> {
  await apiClient.DELETE('/api/v1/patient-attachments/{attachmentId}', {
    params: { path: { attachmentId } }
  });
}

async function bulkDeletePatientAttachmentsFn(
  body: BulkDeletePatientAttachmentsRequest
): Promise<BulkDeletePatientAttachmentsResponse> {
  const response = await apiClient.POST('/api/v1/patient-attachments/bulk-delete', {
    body
  });

  if (response.data === undefined) {
    throw new Error('No data returned from bulk delete patient attachments');
  }

  return response.data;
}

export const functions = {
  getPatientAttachments: getPatientAttachmentsFn,
  getPatientAttachment: getPatientAttachmentFn,
  createPatientAttachment: createPatientAttachmentFn,
  updatePatientAttachment: updatePatientAttachmentFn,
  deletePatientAttachment: deletePatientAttachmentFn,
  bulkDeletePatientAttachments: bulkDeletePatientAttachmentsFn
};

export {
  getPatientAttachmentsFn,
  getPatientAttachmentFn,
  createPatientAttachmentFn,
  updatePatientAttachmentFn,
  deletePatientAttachmentFn,
  bulkDeletePatientAttachmentsFn
};
