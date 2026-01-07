import type { GetPatientAttachmentsQueryParams } from './types';

export const patientAttachmentsKeys = {
  all: ['patient-attachments'] as const,

  lists: () => [...patientAttachmentsKeys.all, 'list'] as const,
  list: (params: GetPatientAttachmentsQueryParams) =>
    [...patientAttachmentsKeys.lists(), params] as const,

  details: () => [...patientAttachmentsKeys.all, 'detail'] as const,
  detail: (attachmentId: string) =>
    [...patientAttachmentsKeys.details(), attachmentId] as const,

  byPatient: (patientId: string) =>
    [...patientAttachmentsKeys.all, 'patient', patientId] as const,

  create: ['patient-attachments', 'create'] as const,
  update: ['patient-attachments', 'update'] as const,
  delete: ['patient-attachments', 'delete'] as const
};
