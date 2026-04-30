import type { InfiniteData, QueryClient } from '@tanstack/react-query';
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

function isPatientAttachmentsInfiniteCache(
  data: unknown
): data is InfiniteData<PatientAttachmentListResponse> {
  if (typeof data !== 'object' || data === null) {
    return false;
  }
  const candidate = data as InfiniteData<PatientAttachmentListResponse>;

  return (
    Array.isArray(candidate.pages) &&
    Array.isArray(candidate.pageParams) &&
    candidate.pages.every(
      (p) =>
        p !== null &&
        typeof p === 'object' &&
        Array.isArray((p as PatientAttachmentListResponse).data)
    )
  );
}

function mapPatientAttachmentListCaches(
  queryClient: QueryClient,
  mapPage: (
    page: PatientAttachmentListResponse
  ) => PatientAttachmentListResponse
): void {
  queryClient.setQueriesData<unknown>(
    { queryKey: patientAttachmentsKeys.lists() },
    (old: unknown) => {
      if (old === undefined) return old;
      if (isPatientAttachmentsInfiniteCache(old)) {
        return {
          ...old,
          pages: old.pages.map(mapPage)
        };
      }

      return mapPage(old as PatientAttachmentListResponse);
    }
  );
}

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

async function onMutateCreatePatientAttachmentImpl(
  queryClient: QueryClient,
  newItem: CreatePatientAttachmentRequest
): Promise<PatientAttachmentOptimisticContext> {
  await queryClient.cancelQueries({
    queryKey: patientAttachmentsKeys.lists(),
    exact: false
  });

  const allListQueries = queryClient.getQueriesData({
    queryKey: patientAttachmentsKeys.lists()
  });
  const previousLists = new Map(
    allListQueries
      .filter(([, data]) => data !== undefined)
      .map(([key, data]) => [JSON.stringify(key), data])
  ) as PatientAttachmentOptimisticContext['previousLists'];

  const item: PatientAttachmentListItem = {
    id: crypto.randomUUID(),
    patientId: newItem.patientId,
    organizationId: '',
    key: newItem.key,
    filename: newItem.filename,
    contentType: newItem.contentType,
    size: newItem.size,
    thumbnailKey: newItem.thumbnailKey ?? null,
    notes: newItem.notes ?? null,
    url: '',
    thumbnailUrl: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  const tempId = item.id;

  queryClient.setQueriesData<unknown>(
    { queryKey: patientAttachmentsKeys.lists() },
    (old: unknown) => {
      if (old === undefined) return old;
      if (isPatientAttachmentsInfiniteCache(old)) {
        const [first, ...rest] = old.pages;
        if (!first) return old;

        return {
          ...old,
          pages: [
            {
              ...first,
              data: [item, ...first.data],
              meta: { ...first.meta, total: first.meta.total + 1 }
            },
            ...rest
          ]
        };
      }

      const list = old as PatientAttachmentListResponse;

      return {
        ...list,
        data: [item, ...list.data],
        meta: { ...list.meta, total: list.meta.total + 1 }
      };
    }
  );

  return {
    previousDetail: undefined,
    previousLists,
    tempId
  };
}

export const onMutateCreatePatientAttachment =
  onMutateCreatePatientAttachmentImpl;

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
  mapPatientAttachmentListCaches(queryClient, (page) => ({
    ...page,
    data: page.data.map((attachment) =>
      attachment.id === tempId ? data : attachment
    )
  }));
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
  mapPatientAttachmentListCaches(queryClient, (page) => ({
    ...page,
    data: page.data.map((attachment) =>
      attachment.id === attachmentId ? data : attachment
    )
  }));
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

  const allListQueries = queryClient.getQueriesData({
    queryKey: patientAttachmentsKeys.lists()
  });
  const previousLists = new Map(
    allListQueries
      .filter(([, data]) => data !== undefined)
      .map(([key, data]) => [JSON.stringify(key), data])
  ) as PatientAttachmentOptimisticContext['previousLists'];

  queryClient.setQueriesData<unknown>(
    { queryKey: patientAttachmentsKeys.lists() },
    (old: unknown) => {
      if (old === undefined) return old;
      if (isPatientAttachmentsInfiniteCache(old)) {
        let decremented = false;
        const pages = old.pages.map((page) => {
          const filtered = page.data.filter(
            (attachment) => attachment.id !== attachmentId
          );
          if (filtered.length < page.data.length && !decremented) {
            decremented = true;

            return {
              ...page,
              data: filtered,
              meta: {
                ...page.meta,
                total: Math.max(0, page.meta.total - 1)
              }
            };
          }

          return { ...page, data: filtered };
        });

        return { ...old, pages };
      }

      const list = old as PatientAttachmentListResponse;

      return {
        ...list,
        data: list.data.filter((attachment) => attachment.id !== attachmentId),
        meta: { ...list.meta, total: Math.max(0, list.meta.total - 1) }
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
