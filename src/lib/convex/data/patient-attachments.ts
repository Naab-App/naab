import { useMutation } from '@/lib/convex/mutation-state';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useMemo } from 'react';
import { useQuery as useConvexQuery } from '@/lib/convex/convex-react-bindings';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import { PATIENT_ATTACHMENTS_PAGE_SIZE } from '@/constants/pages/_app/patient-detail';
import { functions } from '@/lib/convex/data/requests/patient-attachments';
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

function resolveAttachmentsEnabled(
  convexAuthedQuerySkip: boolean,
  enabled: unknown
) {
  return enabled === false ? false : !convexAuthedQuerySkip;
}

export const hooks = {
  useGetPatientAttachments: (
    params: GetPatientAttachmentsQueryParams,
    options?: { enabled?: boolean }
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const isEnabled =
      !!params.patientId &&
      resolveAttachmentsEnabled(convexAuthedQuerySkip, options?.enabled);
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
    const isLoading =
      isEnabled && (convexAuthedQuerySkip || data === undefined);

    return {
      data,
      isLoading,
      isPending: isLoading,
      isFetching: isLoading,
      isError: false,
      error: null
    };
  },

  useInfinitePatientAttachments: (
    params: { patientId: string },
    options?: { enabled?: boolean }
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const isEnabled =
      !!params.patientId &&
      resolveAttachmentsEnabled(convexAuthedQuerySkip, options?.enabled);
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

    const isPending =
      isEnabled && (convexAuthedQuerySkip || liveList === undefined);

    return {
      data,
      isPending,
      fetchNextPage: async () => {},
      hasNextPage: false,
      isFetchingNextPage: false
    };
  },

  useGetPatientAttachment: (
    attachmentId: string,
    options?: { enabled?: boolean }
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const isEnabled =
      !!attachmentId &&
      resolveAttachmentsEnabled(convexAuthedQuerySkip, options?.enabled);
    const data = useConvexQuery(
      convexApi.patientAttachments.get,
      isEnabled ? { attachmentId } : 'skip'
    );
    const isLoading =
      isEnabled && (convexAuthedQuerySkip || data === undefined);

    return {
      data,
      isLoading,
      isPending: isLoading,
      isFetching: isLoading,
      isError: false,
      error: null
    };
  },

  useCreatePatientAttachment: (
    options?: MutationCallbacks<
      CreatePatientAttachmentResponse,
      CreatePatientAttachmentRequest,
      void
    >
  ) => {
    return useMutation<
      CreatePatientAttachmentResponse,
      Error,
      CreatePatientAttachmentRequest,
      void
    >({
      mutationKey: ['patient-attachments', 'create'] as const,
      mutationFn: functions.createPatientAttachment,
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        options?.onSuccess?.(data, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        options?.onSettled?.(data, error, variables, undefined);
      }
    });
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

    return useMutation<UpdatePatientAttachmentResponse, Error, Variables, void>(
      {
        mutationKey: ['patient-attachments', 'update'] as const,
        mutationFn: ({ attachmentId, body }) =>
          functions.updatePatientAttachment(attachmentId, body),
        onError: (error, variables) => {
          options?.onError?.(error, variables, undefined);
        },
        onSuccess: (data, variables) => {
          options?.onSuccess?.(data, variables, undefined);
        },
        onSettled: (data, error, variables) => {
          options?.onSettled?.(data, error, variables, undefined);
        }
      }
    );
  },

  useDeletePatientAttachment: (
    options?: MutationCallbacks<
      void,
      { attachmentId: string; patientId: string },
      void
    >
  ) => {
    return useMutation<
      void,
      Error,
      { attachmentId: string; patientId: string },
      void
    >({
      mutationKey: ['patient-attachments', 'delete'] as const,
      mutationFn: async ({ attachmentId }) => {
        await functions.deletePatientAttachment(attachmentId);
      },
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        options?.onSuccess?.(data, variables, undefined);
      }
    });
  },

  useBulkDeletePatientAttachments: (
    options?: MutationCallbacks<
      BulkDeletePatientAttachmentsResponse,
      BulkDeletePatientAttachmentsRequest,
      undefined
    >
  ) => {
    return useMutation<
      BulkDeletePatientAttachmentsResponse,
      Error,
      BulkDeletePatientAttachmentsRequest,
      undefined
    >({
      mutationKey: ['patient-attachments', 'bulk-delete'] as const,
      mutationFn: functions.bulkDeletePatientAttachments,
      onSettled: (data, error, variables) => {
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        options?.onSuccess?.(data, variables, undefined);
      },
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      }
    });
  }
};

export const patientAttachments = hooks;
