import { useMemo } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import type {
  BulkDeletePatientAttachmentsRequest,
  BulkDeletePatientAttachmentsResponse,
  CreatePatientAttachmentRequest,
  CreatePatientAttachmentResponse,
  GetPatientAttachmentsQueryParams,
  PatientAttachmentListResponse,
  UpdatePatientAttachmentRequest,
  UpdatePatientAttachmentResponse
} from '@/lib/convex/api';
import { useAsyncRequest } from '@/lib/convex/async-request';
import { useQuery as useConvexQuery } from '@/lib/convex/convex-react-bindings';
import {
  type MutationCallbacks,
  withMutationCallbacks
} from '@/lib/convex/data/mutation-callbacks';
import { functions } from '@/lib/convex/data/requests/patient-attachments';
import { PATIENT_ATTACHMENTS_PAGE_SIZE } from '@/constants/pages/_app/patient-detail';

function resolveAttachmentsEnabled(enabled: unknown) {
  return !(enabled === false);
}

export const hooks = {
  useGetPatientAttachments: (
    params: GetPatientAttachmentsQueryParams,
    options?: { enabled?: boolean }
  ) => {
    const isEnabled =
      !!params.patientId && resolveAttachmentsEnabled(options?.enabled);
    const data = useConvexQuery(
      convexApi.patientAttachments.listPageForPatient,
      isEnabled
        ? {
            patientId: params.patientId,
            page: params.page,
            limit: params.limit
          }
        : 'skip'
    );
    const isLoading = isEnabled && data === undefined;

    return { data, isLoading };
  },

  useInfinitePatientAttachments: (
    params: { patientId: string },
    options?: { enabled?: boolean }
  ) => {
    const isEnabled =
      !!params.patientId && resolveAttachmentsEnabled(options?.enabled);
    const liveList = useConvexQuery(
      convexApi.patientAttachments.listForPatient,
      isEnabled ? { patientId: params.patientId } : 'skip'
    );

    const data = useMemo(() => {
      if (liveList === undefined) {
        return undefined;
      }

      const page: PatientAttachmentListResponse = {
        data: liveList,
        meta: {
          total: liveList.length,
          page: 1,
          limit: PATIENT_ATTACHMENTS_PAGE_SIZE,
          totalPages: 1,
          hasNextPage: false,
          hasPrevPage: false
        }
      };

      return {
        pages: [page],
        pageParams: [1]
      };
    }, [liveList]);

    const isLoading = isEnabled && liveList === undefined;

    return {
      data,
      isLoading,
      fetchNextPage: async () => {},
      hasNextPage: false,
      isLoadingNextPage: false
    };
  },

  useGetPatientAttachment: (
    attachmentId: string,
    options?: { enabled?: boolean }
  ) => {
    const isEnabled =
      !!attachmentId && resolveAttachmentsEnabled(options?.enabled);
    const data = useConvexQuery(
      convexApi.patientAttachments.get,
      isEnabled ? { attachmentId } : 'skip'
    );
    const isLoading = isEnabled && data === undefined;

    return { data, isLoading };
  },

  useCreatePatientAttachment: (
    options?: MutationCallbacks<
      CreatePatientAttachmentResponse,
      CreatePatientAttachmentRequest,
      void
    >
  ) => {
    return useAsyncRequest<
      CreatePatientAttachmentResponse,
      Error,
      CreatePatientAttachmentRequest,
      void
    >(withMutationCallbacks(functions.createPatientAttachment, options));
  },

  useUpdatePatientAttachment: (
    options?: MutationCallbacks<
      UpdatePatientAttachmentResponse,
      {
        attachmentId: string;
        body: UpdatePatientAttachmentRequest;
        patientId?: string;
      },
      void
    >
  ) => {
    interface Variables {
      attachmentId: string;
      body: UpdatePatientAttachmentRequest;
      patientId?: string;
    }

    return useAsyncRequest<
      UpdatePatientAttachmentResponse,
      Error,
      Variables,
      void
    >(
      withMutationCallbacks(
        ({ attachmentId, body }) =>
          functions.updatePatientAttachment(attachmentId, body),
        options
      )
    );
  },

  useDeletePatientAttachment: (
    options?: MutationCallbacks<
      void,
      { attachmentId: string; patientId: string },
      void
    >
  ) => {
    return useAsyncRequest<
      void,
      Error,
      { attachmentId: string; patientId: string },
      void
    >(
      withMutationCallbacks(async ({ attachmentId }) => {
        await functions.deletePatientAttachment(attachmentId);
      }, options)
    );
  },

  useBulkDeletePatientAttachments: (
    options?: MutationCallbacks<
      BulkDeletePatientAttachmentsResponse,
      BulkDeletePatientAttachmentsRequest,
      undefined
    >
  ) => {
    return useAsyncRequest<
      BulkDeletePatientAttachmentsResponse,
      Error,
      BulkDeletePatientAttachmentsRequest,
      undefined
    >(withMutationCallbacks(functions.bulkDeletePatientAttachments, options));
  }
};

export const patientAttachments = hooks;
