import type { QueryClient } from '@tanstack/react-query';

import { patientAttachmentsKeys } from './keys';
import type {
  CreatePatientAttachmentRequest,
  PatientAttachmentListResponse,
  PatientAttachmentResponse,
  UpdatePatientAttachmentRequest
} from './types';

export interface PatientAttachmentOptimisticContext {
  previousDetail: PatientAttachmentResponse | undefined;
  previousLists: Map<string, PatientAttachmentListResponse>;
}

/**
 * Saves all list queries matching the patient attachments lists key to a Map for rollback.
 * Must be called BEFORE any mutations to capture the original state.
 */
function saveAllListQueries(
  queryClient: QueryClient
): Map<string, PatientAttachmentListResponse> {
  const allListQueries = queryClient.getQueriesData<PatientAttachmentListResponse>({
    queryKey: patientAttachmentsKeys.lists()
  });

  return new Map(
    allListQueries
      .filter(([, data]) => data !== undefined)
      .map(([key, data]) => [JSON.stringify(key), data as PatientAttachmentListResponse])
  );
}

/**
 * Restores all list queries from a previously saved Map.
 * Used for rollback on error.
 */
function restoreAllListQueries(
  queryClient: QueryClient,
  previousLists: Map<string, PatientAttachmentListResponse>
): void {
  for (const [keyStr, data] of previousLists) {
    const key = JSON.parse(keyStr) as readonly unknown[];
    queryClient.setQueryData(key, data);
  }
}

export async function onMutateCreatePatientAttachment(
  queryClient: QueryClient,
  newAttachment: CreatePatientAttachmentRequest
): Promise<PatientAttachmentOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: patientAttachmentsKeys.lists() });
  await queryClient.cancelQueries({
    queryKey: patientAttachmentsKeys.byPatient(newAttachment.patientId)
  });

  // Save ALL list queries BEFORE mutation
  const previousLists = saveAllListQueries(queryClient);

  // Create optimistic attachment
  const optimisticAttachment: PatientAttachmentListResponse['data'][number] = {
    id: crypto.randomUUID(),
    patientId: newAttachment.patientId,
    organizationId: '',
    fileUrl: newAttachment.fileUrl,
    fileName: newAttachment.fileName,
    fileType: newAttachment.fileType,
    fileSize: newAttachment.fileSize,
    category: newAttachment.category ?? null,
    description: newAttachment.description ?? null,
    uploadedBy: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  // Update all list caches optimistically
  queryClient.setQueriesData<PatientAttachmentListResponse>(
    { queryKey: patientAttachmentsKeys.lists() },
    (old) => {
      if (!old) return old;
      return {
        ...old,
        data: [optimisticAttachment, ...old.data],
        meta: {
          ...old.meta,
          total: old.meta.total + 1
        }
      };
    }
  );

  return { previousDetail: undefined, previousLists };
}

export async function onMutateUpdatePatientAttachment(
  queryClient: QueryClient,
  attachmentId: string,
  updates: Partial<UpdatePatientAttachmentRequest>
): Promise<PatientAttachmentOptimisticContext> {
  await queryClient.cancelQueries({
    queryKey: patientAttachmentsKeys.detail(attachmentId)
  });
  await queryClient.cancelQueries({ queryKey: patientAttachmentsKeys.lists() });

  const previousDetail = queryClient.getQueryData<PatientAttachmentResponse>(
    patientAttachmentsKeys.detail(attachmentId)
  );

  // Save ALL list queries BEFORE mutation
  const previousLists = saveAllListQueries(queryClient);

  // Update detail cache optimistically
  if (previousDetail) {
    queryClient.setQueryData<PatientAttachmentResponse>(
      patientAttachmentsKeys.detail(attachmentId),
      {
        ...previousDetail,
        ...updates,
        updatedAt: new Date().toISOString()
      } as PatientAttachmentResponse
    );
  }

  // Update all list caches optimistically
  queryClient.setQueriesData<PatientAttachmentListResponse>(
    { queryKey: patientAttachmentsKeys.lists() },
    (old) => {
      if (!old) return old;
      return {
        ...old,
        data: old.data.map((attachment) =>
          attachment.id === attachmentId
            ? { ...attachment, ...updates, updatedAt: new Date().toISOString() }
            : attachment
        )
      };
    }
  );

  return { previousDetail, previousLists };
}

export async function onMutateDeletePatientAttachment(
  queryClient: QueryClient,
  attachmentId: string,
  patientId: string
): Promise<PatientAttachmentOptimisticContext> {
  await queryClient.cancelQueries({
    queryKey: patientAttachmentsKeys.detail(attachmentId)
  });
  await queryClient.cancelQueries({ queryKey: patientAttachmentsKeys.lists() });
  await queryClient.cancelQueries({
    queryKey: patientAttachmentsKeys.byPatient(patientId)
  });

  const previousDetail = queryClient.getQueryData<PatientAttachmentResponse>(
    patientAttachmentsKeys.detail(attachmentId)
  );

  // Save ALL list queries BEFORE mutation
  const previousLists = saveAllListQueries(queryClient);

  // Remove from all list caches optimistically
  queryClient.setQueriesData<PatientAttachmentListResponse>(
    { queryKey: patientAttachmentsKeys.lists() },
    (old) => {
      if (!old) return old;
      return {
        ...old,
        data: old.data.filter((attachment) => attachment.id !== attachmentId),
        meta: {
          ...old.meta,
          total: Math.max(0, old.meta.total - 1)
        }
      };
    }
  );

  // Remove detail cache
  queryClient.removeQueries({
    queryKey: patientAttachmentsKeys.detail(attachmentId)
  });

  return { previousDetail, previousLists };
}

export function onErrorPatientAttachment(
  queryClient: QueryClient,
  attachmentId: string | undefined,
  context: PatientAttachmentOptimisticContext | undefined
): void {
  if (context?.previousDetail && attachmentId) {
    queryClient.setQueryData(
      patientAttachmentsKeys.detail(attachmentId),
      context.previousDetail
    );
  }
  // Restore ALL list caches from the saved Map
  if (context?.previousLists) {
    restoreAllListQueries(queryClient, context.previousLists);
  }
}

export function onSettledPatientAttachment(
  queryClient: QueryClient,
  attachmentId?: string,
  patientId?: string
): void {
  queryClient.invalidateQueries({ queryKey: patientAttachmentsKeys.all });
  if (attachmentId) {
    queryClient.invalidateQueries({
      queryKey: patientAttachmentsKeys.detail(attachmentId)
    });
  }
  if (patientId) {
    queryClient.invalidateQueries({
      queryKey: patientAttachmentsKeys.byPatient(patientId)
    });
  }
}
