import { api as convexApi } from '@/lib/convex/api';
import {
  type OptimisticCacheRollback,
  createOptimisticCacheRollback,
  createOptimisticId,
  createOptimisticMutationSnapshot,
  createOptionalOptimisticCacheRollback,
  getListLimit,
  invalidateConvexQueriesForFunctionNames,
  isFirstPageArgs,
  isOptimisticId,
  isRecord,
  setQueryDataWithOptionalOptimisticRollback,
  updateMatchingConvexQueryDataForFunctionNames,
  updatePaginatedMetaTotal
} from '@/lib/convex/cache-updates';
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
import type { QueryClient } from '@tanstack/react-query';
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
  PATIENT_ATTACHMENT_LIST_QUERY_NAME,
  PATIENT_ATTACHMENT_PAGE_QUERY_NAME,
  PATIENT_ATTACHMENT_DETAIL_QUERY_NAME
]);
const OPTIMISTIC_PATIENT_ATTACHMENT_ID_PREFIX =
  'optimistic-patient-attachment:';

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

export interface OptimisticPatientAttachmentCreateSnapshot {
  optimisticAttachment: PatientAttachmentResponse;
  rollback: () => void;
}

export function isOptimisticPatientAttachmentId(
  id: string | null | undefined
): boolean {
  return isOptimisticId(id, OPTIMISTIC_PATIENT_ATTACHMENT_ID_PREFIX);
}

export function invalidatePatientAttachmentConvexQueries(
  queryClient: QueryClient
): Promise<void> {
  return invalidateConvexQueriesForFunctionNames(
    queryClient,
    PATIENT_ATTACHMENT_QUERY_NAMES
  );
}

function createOptimisticPatientAttachmentId(): PatientAttachmentResponse['id'] {
  return createOptimisticId(
    OPTIMISTIC_PATIENT_ATTACHMENT_ID_PREFIX
  ) as PatientAttachmentResponse['id'];
}

function toPatientAttachmentResponse(
  attachment: PatientAttachmentCacheInput
): PatientAttachmentResponse {
  return {
    ...attachment,
    id: attachment.id as PatientAttachmentResponse['id'],
    patientId: attachment.patientId as PatientAttachmentResponse['patientId'],
    organizationId:
      attachment.organizationId as PatientAttachmentResponse['organizationId'],
    thumbnailKey: null,
    url: attachment.url ?? '',
    thumbnailUrl: null
  };
}

function getAttachmentDetailQueryKey(attachmentId: string) {
  if (!isLikelyConvexDocumentId(attachmentId)) {
    return null;
  }

  return patientAttachmentQueries.detail(attachmentId).queryKey;
}

function getPatientAttachmentTimestamp(attachment: {
  createdAt?: string;
}): number {
  const timestamp = Date.parse(attachment.createdAt ?? '');

  return Number.isFinite(timestamp) ? timestamp : 0;
}

function sortPatientAttachments<T extends { createdAt?: string }>(
  attachments: T[]
): T[] {
  return [...attachments].sort(
    (left, right) =>
      getPatientAttachmentTimestamp(right) - getPatientAttachmentTimestamp(left)
  );
}

function matchesPatientAttachmentArgs(
  args: Record<string, unknown> | null,
  patientId: string
): boolean {
  return String(args?.patientId ?? '') === patientId;
}

function isAttachmentListResponse(
  value: unknown
): value is PatientAttachmentListResponse {
  return isRecord(value) && Array.isArray(value.data);
}

function upsertAttachmentInCollection(
  previous: PatientAttachmentCollectionResponse | undefined,
  attachment: PatientAttachmentResponse,
  args: Record<string, unknown> | null,
  options: SyncAttachmentListOptions
): PatientAttachmentCollectionResponse | undefined {
  if (
    !Array.isArray(previous) ||
    !matchesPatientAttachmentArgs(args, attachment.patientId)
  ) {
    return previous;
  }

  const existingIndex = previous.findIndex((item) => item.id === attachment.id);
  if (existingIndex === -1 && !options.insertMissing) {
    return previous;
  }

  const data =
    existingIndex === -1
      ? [attachment, ...previous]
      : previous.map((item) => (item.id === attachment.id ? attachment : item));

  return sortPatientAttachments(data);
}

function upsertAttachmentInPage(
  previous: PatientAttachmentListResponse | undefined,
  attachment: PatientAttachmentResponse,
  args: Record<string, unknown> | null,
  options: SyncAttachmentListOptions
): PatientAttachmentListResponse | undefined {
  if (
    !isAttachmentListResponse(previous) ||
    !matchesPatientAttachmentArgs(args, attachment.patientId) ||
    !isFirstPageArgs(args ?? {})
  ) {
    return previous;
  }

  const existingIndex = previous.data.findIndex(
    (item) => item.id === attachment.id
  );
  if (existingIndex === -1 && !options.insertMissing) {
    return previous;
  }

  const mergedData =
    existingIndex === -1
      ? [attachment, ...previous.data]
      : previous.data.map((item) =>
          item.id === attachment.id ? attachment : item
        );
  const limit = getListLimit(args ?? {}, previous.meta, mergedData.length);
  const data = sortPatientAttachments(mergedData).slice(0, limit);
  const metaDelta = existingIndex === -1 ? 1 : 0;

  return {
    ...previous,
    data,
    meta: updatePaginatedMetaTotal(
      previous.meta,
      metaDelta
    ) as PatientAttachmentListResponse['meta']
  };
}

function syncAttachmentInCachedLists(
  queryClient: QueryClient,
  attachment: PatientAttachmentResponse,
  rollbacks?: OptimisticCacheRollback[],
  options: SyncAttachmentListOptions = {}
): void {
  updateMatchingConvexQueryDataForFunctionNames<
    PatientAttachmentCollectionResponse | PatientAttachmentListResponse
  >(
    queryClient,
    PATIENT_ATTACHMENT_LIST_QUERY_NAMES,
    (previous, args, _queryKey, queryName) => {
      if (queryName === PATIENT_ATTACHMENT_LIST_QUERY_NAME) {
        return upsertAttachmentInCollection(
          previous as PatientAttachmentCollectionResponse | undefined,
          attachment,
          args,
          options
        );
      }

      return upsertAttachmentInPage(
        previous as PatientAttachmentListResponse | undefined,
        attachment,
        args,
        options
      );
    },
    rollbacks
  );
}

function patchAttachmentItem<T extends PatientAttachmentListItem>(
  attachment: T,
  attachmentId: string,
  patch: PatientAttachmentUpdatePatch
): T {
  if (attachment.id !== attachmentId) {
    return attachment;
  }

  return {
    ...attachment,
    ...patch
  };
}

function patchAttachmentCollection<T extends PatientAttachmentListItem>(
  data: T[],
  attachmentId: string,
  patch: PatientAttachmentUpdatePatch
): T[] {
  let didChange = false;
  const nextData = data.map((attachment) => {
    const patched = patchAttachmentItem(attachment, attachmentId, patch);
    if (patched !== attachment) {
      didChange = true;
    }

    return patched;
  });

  return didChange ? nextData : data;
}

function patchAttachmentInCachedLists(
  queryClient: QueryClient,
  attachmentId: string,
  patch: PatientAttachmentUpdatePatch,
  rollbacks?: OptimisticCacheRollback[]
): void {
  updateMatchingConvexQueryDataForFunctionNames<
    PatientAttachmentCollectionResponse | PatientAttachmentListResponse
  >(
    queryClient,
    PATIENT_ATTACHMENT_LIST_QUERY_NAMES,
    (previous, _args, _queryKey, queryName) => {
      if (queryName === PATIENT_ATTACHMENT_LIST_QUERY_NAME) {
        if (!Array.isArray(previous)) {
          return previous;
        }

        const data = patchAttachmentCollection(previous, attachmentId, patch);

        return data === previous ? previous : data;
      }

      if (!isAttachmentListResponse(previous)) {
        return previous;
      }

      const data = patchAttachmentCollection(
        previous.data,
        attachmentId,
        patch
      );

      return data === previous.data
        ? previous
        : {
            ...previous,
            data
          };
    },
    rollbacks
  );
}

function removeAttachmentFromCollection<T extends PatientAttachmentListItem>(
  data: T[],
  attachmentId: string
): T[] {
  if (!data.some((attachment) => attachment.id === attachmentId)) {
    return data;
  }

  return data.filter((attachment) => attachment.id !== attachmentId);
}

function removeAttachmentFromCachedLists(
  queryClient: QueryClient,
  attachmentId: string,
  rollbacks?: OptimisticCacheRollback[]
): void {
  updateMatchingConvexQueryDataForFunctionNames<
    PatientAttachmentCollectionResponse | PatientAttachmentListResponse
  >(
    queryClient,
    PATIENT_ATTACHMENT_LIST_QUERY_NAMES,
    (previous, _args, _queryKey, queryName) => {
      if (queryName === PATIENT_ATTACHMENT_LIST_QUERY_NAME) {
        if (!Array.isArray(previous)) {
          return previous;
        }

        const data = removeAttachmentFromCollection(previous, attachmentId);

        return data === previous ? previous : data;
      }

      if (!isAttachmentListResponse(previous)) {
        return previous;
      }

      const data = removeAttachmentFromCollection(previous.data, attachmentId);

      return data === previous.data
        ? previous
        : {
            ...previous,
            data,
            meta: updatePaginatedMetaTotal(
              previous.meta,
              -1
            ) as PatientAttachmentListResponse['meta']
          };
    },
    rollbacks
  );
}

function setAttachmentDetailQuery(
  queryClient: QueryClient,
  attachment: PatientAttachmentResponse,
  rollbacks?: OptimisticCacheRollback[]
): void {
  const queryKey = getAttachmentDetailQueryKey(attachment.id);
  if (!queryKey) {
    return;
  }

  setQueryDataWithOptionalOptimisticRollback<PatientAttachmentResponse>(
    queryClient,
    queryKey,
    () => attachment,
    rollbacks
  );
}

function patchAttachmentDetailQuery(
  queryClient: QueryClient,
  attachmentId: string,
  patch: PatientAttachmentUpdatePatch,
  rollbacks?: OptimisticCacheRollback[]
): void {
  const queryKey = getAttachmentDetailQueryKey(attachmentId);
  if (!queryKey) {
    return;
  }

  setQueryDataWithOptionalOptimisticRollback<PatientAttachmentResponse>(
    queryClient,
    queryKey,
    (previous) => {
      if (!previous || previous.id !== attachmentId) {
        return previous;
      }

      return {
        ...previous,
        ...patch
      };
    },
    rollbacks
  );
}

function clearAttachmentDetailQuery(
  queryClient: QueryClient,
  attachmentId: string,
  rollbacks?: OptimisticCacheRollback[]
): void {
  const queryKey = getAttachmentDetailQueryKey(attachmentId);
  if (!queryKey) {
    return;
  }

  setQueryDataWithOptionalOptimisticRollback<PatientAttachmentResponse>(
    queryClient,
    queryKey,
    (previous) => (previous ? undefined : previous),
    rollbacks
  );
}

function buildOptimisticPatientAttachment(
  body: CreatePatientAttachmentRequest,
  optimistic?: CreatePatientAttachmentOptimisticInput
): PatientAttachmentResponse {
  const nowIso = new Date().toISOString();

  return {
    id: createOptimisticPatientAttachmentId(),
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
}

function toAttachmentUpdatePatch(
  body: UpdatePatientAttachmentRequest
): PatientAttachmentUpdatePatch | null {
  if (body.notes === undefined) {
    return null;
  }

  return {
    notes: body.notes ?? null,
    updatedAt: new Date().toISOString()
  };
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

  setAttachmentDetailQuery(queryClient, optimisticAttachment, rollbacks);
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

  setAttachmentDetailQuery(queryClient, cacheAttachment);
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
  patchAttachmentDetailQuery(queryClient, attachmentId, patch, rollbacks);
  patchAttachmentInCachedLists(queryClient, attachmentId, patch, rollbacks);

  if (rollbacks.length === 0) {
    return null;
  }

  return createOptimisticCacheRollback(queryClient, rollbacks);
}

export function removePatientAttachmentFromCache(
  queryClient: QueryClient,
  attachmentId: string,
  rollbacks?: OptimisticCacheRollback[]
): void {
  clearAttachmentDetailQuery(queryClient, attachmentId, rollbacks);
  removeAttachmentFromCachedLists(queryClient, attachmentId, rollbacks);

  if (!rollbacks) {
    const queryKey = getAttachmentDetailQueryKey(attachmentId);
    if (queryKey) {
      queryClient.removeQueries({
        queryKey,
        exact: true
      });
    }
  }
}

export function removePatientAttachmentsFromCache(
  queryClient: QueryClient,
  attachmentIds: string[]
): void {
  const uniqueAttachmentIds = [...new Set(attachmentIds)];

  uniqueAttachmentIds.forEach((attachmentId) => {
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
