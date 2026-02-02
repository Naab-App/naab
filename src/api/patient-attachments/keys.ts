import type { GetPatientAttachmentsQueryParams } from './types';

export const keys = {
  all: ['patient-attachments'] as const,

  lists: () => [...keys.all, 'list'] as const,
  list: (params: GetPatientAttachmentsQueryParams) =>
    [...keys.lists(), params] as const,

  details: () => [...keys.all, 'detail'] as const,
  detail: (attachmentId: string) =>
    [...keys.details(), attachmentId] as const,

  byPatient: (patientId: string) =>
    [...keys.all, 'patient', patientId] as const,

  create: ['patient-attachments', 'create'] as const,
  update: ['patient-attachments', 'update'] as const,
  delete: ['patient-attachments', 'delete'] as const
};

export const patientAttachmentsKeys = keys;
