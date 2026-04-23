import type { InfiniteData, QueryClient } from '@/lib/convex/live-state';
import { patientAttachmentsKeys } from './keys';
import type {
  PatientAttachmentListResponse,
  PatientAttachmentResponse
} from '../common/api-types';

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

export function setPatientAttachmentCreatedFromResponse(
  queryClient: QueryClient,
  data: PatientAttachmentResponse
): void {
  queryClient.setQueryData<PatientAttachmentResponse>(
    patientAttachmentsKeys.detail(data.id),
    data
  );
  mapPatientAttachmentListCaches(queryClient, (page) => {
    if (page.data.some((a) => a.id === data.id)) {
      return {
        ...page,
        data: page.data.map((attachment) =>
          attachment.id === data.id ? data : attachment
        )
      };
    }

    return { ...page, data: [data, ...page.data] };
  });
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
