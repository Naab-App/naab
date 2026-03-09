import type { QueryClient } from '@tanstack/react-query';
import type { OptimisticContext } from '../common/cache-utils-factory';
import { createCacheUtils } from '../common/cache-utils-factory';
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

export function setCreatedPatientAttachmentFromResponse(
  queryClient: QueryClient,
  tempId: string,
  data: PatientAttachmentResponse
): void {
  queryClient.setQueryData<PatientAttachmentResponse>(
    patientAttachmentsKeys.detail(data.id),
    data
  );
  queryClient.setQueriesData<PatientAttachmentListResponse>(
    { queryKey: patientAttachmentsKeys.lists() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((attachment) =>
          attachment.id === tempId ? data : attachment
        )
      };
    }
  );
}

export function setPatientAttachmentFromResponse(
  queryClient: QueryClient,
  attachmentId: string,
  data: PatientAttachmentResponse
): void {
  queryClient.setQueryData<PatientAttachmentResponse>(
    patientAttachmentsKeys.detail(attachmentId),
    data
  );
  queryClient.setQueriesData<PatientAttachmentListResponse>(
    { queryKey: patientAttachmentsKeys.lists() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((attachment) =>
          attachment.id === attachmentId ? data : attachment
        )
      };
    }
  );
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

  if (context?.previousLists && context.previousLists.size > 0) {
    for (const [serializedKey, data] of context.previousLists) {
      const queryKey = JSON.parse(serializedKey) as readonly unknown[];
      queryClient.setQueryData(queryKey, data);
    }

    return;
  }

  cacheUtils.onError(queryClient, attachmentId, context);
}

export async function onMutateDeletePatientAttachment(
  queryClient: QueryClient,
  attachmentId: string,
  patientId: string
): Promise<PatientAttachmentOptimisticContext> {
  await queryClient.cancelQueries({
    queryKey: patientAttachmentsKeys.detail(attachmentId)
  });
  await queryClient.cancelQueries({
    queryKey: patientAttachmentsKeys.lists(),
    exact: false
  });
  await queryClient.cancelQueries({
    queryKey: patientAttachmentsKeys.byPatient(patientId)
  });

  const previousDetail = queryClient.getQueryData<PatientAttachmentResponse>(
    patientAttachmentsKeys.detail(attachmentId)
  );

  const allListQueries =
    queryClient.getQueriesData<PatientAttachmentListResponse>({
      queryKey: patientAttachmentsKeys.lists()
    });
  const previousLists = new Map(
    allListQueries
      .filter(([, data]) => data !== undefined)
      .map(([key, data]) => [
        JSON.stringify(key),
        data as PatientAttachmentListResponse
      ])
  );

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

  queryClient.removeQueries({
    queryKey: patientAttachmentsKeys.detail(attachmentId)
  });

  return { previousDetail, previousLists };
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
