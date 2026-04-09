import type { paths } from '@/@types/generated/api';
import type { UseQueryOptions } from '@tanstack/react-query';

export type PatientAttachmentListResponse =
  paths['/api/v1/patient-attachments']['get']['responses']['200']['content']['application/json'];

export type PatientAttachmentResponse =
  paths['/api/v1/patient-attachments/{attachmentId}']['get']['responses']['200']['content']['application/json'];

export type PatientAttachment = PatientAttachmentListResponse['data'][number];

export type CreatePatientAttachmentRequest = NonNullable<
  paths['/api/v1/patient-attachments']['post']['requestBody']
>['content']['application/json'];

export type CreatePatientAttachmentResponse =
  paths['/api/v1/patient-attachments']['post']['responses']['201']['content']['application/json'];

export type UpdatePatientAttachmentRequest = NonNullable<
  paths['/api/v1/patient-attachments/{attachmentId}']['patch']['requestBody']
>['content']['application/json'];

export type UpdatePatientAttachmentResponse =
  paths['/api/v1/patient-attachments/{attachmentId}']['patch']['responses']['200']['content']['application/json'];

export type GetPatientAttachmentsQueryParams =
  paths['/api/v1/patient-attachments']['get']['parameters']['query'];

export type BulkDeletePatientAttachmentsRequest = NonNullable<
  paths['/api/v1/patient-attachments/bulk-delete']['post']['requestBody']
>['content']['application/json'];

export type BulkDeletePatientAttachmentsResponse =
  paths['/api/v1/patient-attachments/bulk-delete']['post']['responses']['200']['content']['application/json'];

export type PatientAttachmentsQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;
