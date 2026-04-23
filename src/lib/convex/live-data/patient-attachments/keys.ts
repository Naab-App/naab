import { PATIENT_ATTACHMENTS_PAGE_SIZE } from './constants';
import type { GetPatientAttachmentsQueryParams } from '../common/api-types';

export type PatientAttachmentsInfiniteListParams = Omit<
  GetPatientAttachmentsQueryParams,
  'page'
>;

export const keys = {
  all: ['patient-attachments'] as const,

  lists: () => [...keys.all, 'list'] as const,
  list: (params: GetPatientAttachmentsQueryParams) =>
    [...keys.lists(), params] as const,
  infiniteList: (params: PatientAttachmentsInfiniteListParams) =>
    [
      ...keys.lists(),
      'infinite',
      {
        ...params,
        limit: params.limit ?? PATIENT_ATTACHMENTS_PAGE_SIZE
      }
    ] as const,

  details: () => [...keys.all, 'detail'] as const,
  detail: (attachmentId: string) => [...keys.details(), attachmentId] as const,

  byPatient: (patientId: string) =>
    [...keys.all, 'patient', patientId] as const,

  create: ['patient-attachments', 'create'] as const,
  update: ['patient-attachments', 'update'] as const,
  delete: ['patient-attachments', 'delete'] as const,
  bulkDelete: ['patient-attachments', 'bulk-delete'] as const
};

export const patientAttachmentsKeys = keys;
