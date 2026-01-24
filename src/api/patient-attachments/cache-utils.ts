import type { QueryClient } from '@tanstack/react-query';

import { createCacheUtils, type OptimisticContext } from '../common';
import { patientAttachmentsKeys } from './keys';
import type {
  CreatePatientAttachmentRequest,
  PatientAttachmentListResponse,
  PatientAttachmentResponse,
  UpdatePatientAttachmentRequest
} from './types';

type PatientAttachmentListItem = PatientAttachmentListResponse['data'][number];

export type PatientAttachmentOptimisticContext = OptimisticContext<
  PatientAttachmentResponse,
  PatientAttachmentListResponse
>;

const cacheUtils = createCacheUtils<
  PatientAttachmentResponse,
  PatientAttachmentListResponse,
  CreatePatientAttachmentRequest,
  UpdatePatientAttachmentRequest,
  PatientAttachmentListItem
>({
  keys: {
    all: patientAttachmentsKeys.all,
    lists: patientAttachmentsKeys.lists,
    detail: patientAttachmentsKeys.detail
  },
  createOptimisticItem: (newAttachment) => ({
    id: crypto.randomUUID(),
    patientId: newAttachment.patientId,
    organizationId: '',
    key: newAttachment.key,
    filename: newAttachment.filename,
    contentType: newAttachment.contentType,
    size: newAttachment.size,
    thumbnailKey: newAttachment.thumbnailKey ?? null,
    notes: newAttachment.notes ?? null,
    url: '',
    thumbnailUrl: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  })
});

export const onMutateCreatePatientAttachment = cacheUtils.onMutateCreate;
export const onMutateUpdatePatientAttachment = cacheUtils.onMutateUpdate;
export const onErrorPatientAttachment = cacheUtils.onError;

/**
 * Custom delete mutation handler that also handles the byPatient query key.
 * This extends the factory pattern to handle patient-specific cache invalidation.
 */
export async function onMutateDeletePatientAttachment(
  queryClient: QueryClient,
  attachmentId: string,
  patientId: string
): Promise<PatientAttachmentOptimisticContext> {
  // Cancel all relevant queries to prevent race conditions
  await queryClient.cancelQueries({ queryKey: patientAttachmentsKeys.detail(attachmentId) });
  await queryClient.cancelQueries({ queryKey: patientAttachmentsKeys.lists(), exact: false });
  await queryClient.cancelQueries({ queryKey: patientAttachmentsKeys.byPatient(patientId) });

  // Save previous state for rollback
  const previousDetail = queryClient.getQueryData<PatientAttachmentResponse>(
    patientAttachmentsKeys.detail(attachmentId)
  );

  // Save all list queries for rollback
  const allListQueries = queryClient.getQueriesData<PatientAttachmentListResponse>({
    queryKey: patientAttachmentsKeys.lists()
  });
  const previousLists = new Map(
    allListQueries
      .filter(([, data]) => data !== undefined)
      .map(([key, data]) => [JSON.stringify(key), data as PatientAttachmentListResponse])
  );

  // Optimistically update all list caches
  queryClient.setQueriesData<PatientAttachmentListResponse>(
    { queryKey: patientAttachmentsKeys.lists() },
    (old) => {
      if (!old) return old;
      return {
        ...old,
        data: old.data.filter((attachment) => attachment.id !== attachmentId),
        meta: { ...old.meta, total: Math.max(0, old.meta.total - 1) }
      };
    }
  );

  // Remove the detail query
  queryClient.removeQueries({ queryKey: patientAttachmentsKeys.detail(attachmentId) });

  return { previousDetail, previousLists };
}

/**
 * Settlement handler that invalidates all relevant queries after mutation completes.
 */
export function onSettledPatientAttachment(
  queryClient: QueryClient,
  attachmentId?: string,
  patientId?: string
): void {
  queryClient.invalidateQueries({ queryKey: patientAttachmentsKeys.all });
  if (attachmentId) {
    queryClient.invalidateQueries({ queryKey: patientAttachmentsKeys.detail(attachmentId) });
  }
  if (patientId) {
    queryClient.invalidateQueries({ queryKey: patientAttachmentsKeys.byPatient(patientId) });
  }
}

// Convenience aliases for consistency with other cache-utils
export const optimisticUpdatePatientAttachment = cacheUtils.onMutateUpdate;
export const rollbackPatientAttachment = cacheUtils.onError;
