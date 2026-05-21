import { api as convexApi } from '@/lib/convex/api';
import { queries as patientAttachmentQueries } from '@/lib/convex/data/patient-attachments/queries';
import type {
  CreatePatientAttachmentOptimisticInput,
  CreatePatientAttachmentRequest,
  PatientAttachmentCollectionResponse,
  PatientAttachmentListItem,
  PatientAttachmentListResponse,
  PatientAttachmentResponse,
  UpdatePatientAttachmentRequest
} from '@/lib/convex/data/patient-attachments/types';
import { isLikelyConvexDocumentId } from '@/lib/convex/ids';
import {
  type OptimisticCacheRollback,
  createOptimisticCacheRollback,
  createOptimisticId,
  createOptimisticMutationSnapshot,
  createOptionalOptimisticCacheRollback,
  getListLimit,
  invalidateConvexQueriesForFunctionNames,
  isFirstPageArgs,
  isRecord,
  setQueryDataWithOptionalOptimisticRollback,
  updateMatchingConvexQueryDataForFunctionNames,
  updatePaginatedMetaTotal
} from '@/lib/convex/optimistics';
import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const PATIENT_ATTACHMENT_LIST_QUERY_NAME = getFunctionName(
  convexApi.patientAttachments.listForPatient
);
const PATIENT_ATTACHMENT_PAGE_QUERY_NAME = getFunctionName(
  convexApi.patientAttachments.listPageForPatient
);
const PATIENT_ATTACHMENT_DETAIL_QUERY_NAME = getFunctionName(
  convexApi.patientAttachments.get
);
const PATIENT_ATTACHMENT_LIST_QUERY_NAMES = new Set([
  PATIENT_ATTACHMENT_LIST_QUERY_NAME,
  PATIENT_ATTACHMENT_PAGE_QUERY_NAME
]);
const PATIENT_ATTACHMENT_QUERY_NAMES = new Set([
  ...PATIENT_ATTACHMENT_LIST_QUERY_NAMES,
  PATIENT_ATTACHMENT_DETAIL_QUERY_NAME
]);
const OPTIMISTIC_PATIENT_ATTACHMENT_ID_PREFIX =
  'optimistic-patient-attachment:';

type AttachmentListData =
  | PatientAttachmentCollectionResponse
  | PatientAttachmentListResponse;
interface PatientAttachmentUpdatePatch {
  notes?: string | null;
  updatedAt?: string;
}
interface SyncAttachmentListOptions {
  insertMissing?: boolean;
}
interface PatientAttachmentCacheInput {
  id: string;
  patientId: string;
  organizationId: string;
  key: string;
  filename: string;
  contentType: string;
  size: number;
  thumbnailKey: string | null;
  notes: string | null;
  url: string | null;
  thumbnailUrl: string | null;
  createdAt: string;
  updatedAt: string;
}
interface OptimisticPatientAttachmentCreateSnapshot {
  optimisticAttachment: PatientAttachmentResponse;
  rollback: () => void;
}

const sortByCreatedAt = <T extends { createdAt?: string }>(items: T[]) =>
  [...items].sort((left, right) => {
    const leftTime = Date.parse(left.createdAt ?? '');
    const rightTime = Date.parse(right.createdAt ?? '');

    return (
      (Number.isFinite(rightTime) ? rightTime : 0) -
      (Number.isFinite(leftTime) ? leftTime : 0)
    );
  });

const matchesPatient = (
  args: Record<string, unknown> | null,
  patientId: string
) => String(args?.patientId ?? '') === patientId;

const isPageResponse = (
  value: unknown
): value is PatientAttachmentListResponse =>
  isRecord(value) && Array.isArray(value.data);

const getDetailQueryKey = (attachmentId: string): QueryKey | null =>
  isLikelyConvexDocumentId(attachmentId)
    ? patientAttachmentQueries.detail(attachmentId).queryKey
    : null;

const updateListCaches = (
  queryClient: QueryClient,
  updater: (
    previous: AttachmentListData | undefined,
    queryName: string,
    args: Record<string, unknown> | null
  ) => AttachmentListData | undefined,
  rollbacks?: OptimisticCacheRollback[]
) =>
  updateMatchingConvexQueryDataForFunctionNames<AttachmentListData>(
    queryClient,
    PATIENT_ATTACHMENT_LIST_QUERY_NAMES,
    (previous, args, _queryKey, queryName) =>
      updater(previous, queryName, args),
    rollbacks
  );

const setDetailCache = (
  queryClient: QueryClient,
  attachmentId: string,
  updater: (
    previous: PatientAttachmentResponse | undefined
  ) => PatientAttachmentResponse | undefined,
  rollbacks?: OptimisticCacheRollback[]
) => {
  const queryKey = getDetailQueryKey(attachmentId);
  if (queryKey) {
    setQueryDataWithOptionalOptimisticRollback(
      queryClient,
      queryKey,
      updater,
      rollbacks
    );
  }
};

const mergeAttachments = <T extends PatientAttachmentListItem>(
  items: T[],
  attachment: PatientAttachmentResponse,
  insertMissing: boolean
): T[] | null => {
  const index = items.findIndex((item) => item.id === attachment.id);
  if (index === -1 && !insertMissing) {
    return null;
  }

  return sortByCreatedAt(
    index === -1
      ? [attachment as T, ...items]
      : items.map((item) =>
          item.id === attachment.id ? (attachment as T) : item
        )
  );
};

const patchAttachments = <T extends PatientAttachmentListItem>(
  items: T[],
  attachmentId: string,
  patch: PatientAttachmentUpdatePatch
): T[] | null => {
  let changed = false;
  const next = items.map((item) => {
    if (item.id !== attachmentId) {
      return item;
    }

    changed = true;

    return { ...item, ...patch };
  });

  return changed ? next : null;
};

const removeAttachments = <T extends PatientAttachmentListItem>(
  items: T[],
  attachmentId: string
): T[] | null =>
  items.some((item) => item.id === attachmentId)
    ? items.filter((item) => item.id !== attachmentId)
    : null;

const toPatientAttachmentResponse = (
  attachment: PatientAttachmentCacheInput
): PatientAttachmentResponse => ({
  ...attachment,
  id: attachment.id as PatientAttachmentResponse['id'],
  patientId: attachment.patientId as PatientAttachmentResponse['patientId'],
  organizationId:
    attachment.organizationId as PatientAttachmentResponse['organizationId'],
  thumbnailKey: null,
  url: attachment.url ?? '',
  thumbnailUrl: null
});

const buildOptimisticPatientAttachment = (
  body: CreatePatientAttachmentRequest,
  optimistic?: CreatePatientAttachmentOptimisticInput
): PatientAttachmentResponse => {
  const nowIso = new Date().toISOString();

  return {
    id: createOptimisticId(
      OPTIMISTIC_PATIENT_ATTACHMENT_ID_PREFIX
    ) as PatientAttachmentResponse['id'],
    patientId: body.patientId,
    organizationId: '' as PatientAttachmentResponse['organizationId'],
    key: body.storageId,
    filename: body.fileName,
    contentType: optimistic?.contentType ?? 'application/octet-stream',
    size: optimistic?.size ?? 0,
    thumbnailKey: null,
    notes: body.notes ?? null,
    url: optimistic?.url ?? '',
    thumbnailUrl: null,
    createdAt: nowIso,
    updatedAt: nowIso
  };
};

const toAttachmentUpdatePatch = (
  body: UpdatePatientAttachmentRequest
): PatientAttachmentUpdatePatch | null =>
  body.notes === undefined
    ? null
    : { notes: body.notes ?? null, updatedAt: new Date().toISOString() };

const syncAttachmentInCachedLists = (
  queryClient: QueryClient,
  attachment: PatientAttachmentResponse,
  rollbacks?: OptimisticCacheRollback[],
  options: SyncAttachmentListOptions = {}
) =>
  updateListCaches(
    queryClient,
    (previous, queryName, args) => {
      if (!matchesPatient(args, attachment.patientId)) {
        return previous;
      }

      if (queryName === PATIENT_ATTACHMENT_LIST_QUERY_NAME) {
        if (!Array.isArray(previous)) {
          return previous;
        }

        return (
          mergeAttachments(
            previous,
            attachment,
            options.insertMissing ?? false
          ) ?? previous
        );
      }

      if (!isPageResponse(previous) || !isFirstPageArgs(args ?? {})) {
        return previous;
      }

      const existingIndex = previous.data.findIndex(
        (item: PatientAttachmentListItem) => item.id === attachment.id
      );
      const merged = mergeAttachments(
        previous.data,
        attachment,
        options.insertMissing ?? false
      );
      if (!merged) {
        return previous;
      }

      const data = sortByCreatedAt(merged).slice(
        0,
        getListLimit(args ?? {}, previous.meta, merged.length)
      );
      const wasNew = existingIndex === -1;

      return {
        ...previous,
        data,
        meta: updatePaginatedMetaTotal(
          previous.meta,
          wasNew ? 1 : 0
        ) as PatientAttachmentListResponse['meta']
      };
    },
    rollbacks
  );

const patchAttachmentInCachedLists = (
  queryClient: QueryClient,
  attachmentId: string,
  patch: PatientAttachmentUpdatePatch,
  rollbacks?: OptimisticCacheRollback[]
) =>
  updateListCaches(
    queryClient,
    (previous, queryName) => {
      if (queryName === PATIENT_ATTACHMENT_LIST_QUERY_NAME) {
        if (!Array.isArray(previous)) {
          return previous;
        }

        const data = patchAttachments(previous, attachmentId, patch);

        return data ?? previous;
      }

      if (!isPageResponse(previous)) {
        return previous;
      }

      const data = patchAttachments(previous.data, attachmentId, patch);

      return data ? { ...previous, data } : previous;
    },
    rollbacks
  );

const removeAttachmentFromCachedLists = (
  queryClient: QueryClient,
  attachmentId: string,
  rollbacks?: OptimisticCacheRollback[]
) =>
  updateListCaches(
    queryClient,
    (previous, queryName) => {
      if (queryName === PATIENT_ATTACHMENT_LIST_QUERY_NAME) {
        if (!Array.isArray(previous)) {
          return previous;
        }

        const data = removeAttachments(previous, attachmentId);

        return data ?? previous;
      }

      if (!isPageResponse(previous)) {
        return previous;
      }

      const data = removeAttachments(previous.data, attachmentId);

      return data
        ? {
            ...previous,
            data,
            meta: updatePaginatedMetaTotal(
              previous.meta,
              -1
            ) as PatientAttachmentListResponse['meta']
          }
        : previous;
    },
    rollbacks
  );

export function invalidatePatientAttachmentConvexQueries(
  queryClient: QueryClient
): Promise<void> {
  return invalidateConvexQueriesForFunctionNames(
    queryClient,
    PATIENT_ATTACHMENT_QUERY_NAMES
  );
}

export function applyOptimisticPatientAttachmentCreate(
  queryClient: QueryClient,
  body: CreatePatientAttachmentRequest,
  optimistic?: CreatePatientAttachmentOptimisticInput
): OptimisticPatientAttachmentCreateSnapshot {
  const optimisticAttachment = buildOptimisticPatientAttachment(
    body,
    optimistic
  );
  const rollbacks: OptimisticCacheRollback[] = [];

  setDetailCache(
    queryClient,
    optimisticAttachment.id,
    () => optimisticAttachment,
    rollbacks
  );
  syncAttachmentInCachedLists(queryClient, optimisticAttachment, rollbacks, {
    insertMissing: true
  });

  return createOptimisticMutationSnapshot(queryClient, rollbacks, {
    optimisticAttachment
  });
}

export function syncPatientAttachmentToCache(
  queryClient: QueryClient,
  attachment: PatientAttachmentCacheInput,
  options: SyncAttachmentListOptions = {}
): void {
  const cacheAttachment = toPatientAttachmentResponse(attachment);

  setDetailCache(queryClient, cacheAttachment.id, () => cacheAttachment);
  syncAttachmentInCachedLists(queryClient, cacheAttachment, undefined, options);
}

export function replaceOptimisticPatientAttachmentCreate(
  queryClient: QueryClient,
  snapshot: OptimisticPatientAttachmentCreateSnapshot,
  attachment: PatientAttachmentCacheInput
): void {
  snapshot.rollback();
  removePatientAttachmentFromCache(
    queryClient,
    snapshot.optimisticAttachment.id
  );
  syncPatientAttachmentToCache(queryClient, attachment, {
    insertMissing: true
  });
}

export function applyOptimisticPatientAttachmentUpdate(
  queryClient: QueryClient,
  attachmentId: string,
  body: UpdatePatientAttachmentRequest
): (() => void) | null {
  const patch = toAttachmentUpdatePatch(body);
  if (!patch) {
    return null;
  }

  const rollbacks: OptimisticCacheRollback[] = [];

  setDetailCache(
    queryClient,
    attachmentId,
    (previous) =>
      previous?.id === attachmentId ? { ...previous, ...patch } : previous,
    rollbacks
  );
  patchAttachmentInCachedLists(queryClient, attachmentId, patch, rollbacks);

  return rollbacks.length > 0
    ? createOptimisticCacheRollback(queryClient, rollbacks)
    : null;
}

export function removePatientAttachmentFromCache(
  queryClient: QueryClient,
  attachmentId: string,
  rollbacks?: OptimisticCacheRollback[]
): void {
  setDetailCache(
    queryClient,
    attachmentId,
    (previous) => (previous ? undefined : previous),
    rollbacks
  );
  removeAttachmentFromCachedLists(queryClient, attachmentId, rollbacks);

  if (!rollbacks) {
    const queryKey = getDetailQueryKey(attachmentId);
    if (queryKey) {
      queryClient.removeQueries({ queryKey, exact: true });
    }
  }
}

export function removePatientAttachmentsFromCache(
  queryClient: QueryClient,
  attachmentIds: string[]
): void {
  [...new Set(attachmentIds)].forEach((attachmentId) => {
    removePatientAttachmentFromCache(queryClient, attachmentId);
  });
}

export function applyOptimisticPatientAttachmentDelete(
  queryClient: QueryClient,
  attachmentId: string
): { rollback: () => void } {
  const rollbacks: OptimisticCacheRollback[] = [];

  removePatientAttachmentFromCache(queryClient, attachmentId, rollbacks);

  return {
    rollback: createOptionalOptimisticCacheRollback(queryClient, rollbacks)
  };
}

export function applyOptimisticPatientAttachmentBulkDelete(
  queryClient: QueryClient,
  attachmentIds: string[]
): { rollback: () => void } {
  const rollbacks: OptimisticCacheRollback[] = [];

  [...new Set(attachmentIds)].forEach((attachmentId) => {
    removePatientAttachmentFromCache(queryClient, attachmentId, rollbacks);
  });

  return {
    rollback: createOptionalOptimisticCacheRollback(queryClient, rollbacks)
  };
}
