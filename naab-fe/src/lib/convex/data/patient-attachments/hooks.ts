import { useMemo } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import { queries as patientAttachmentQueries } from '@/lib/convex/data/patient-attachments/queries';
import type {
  BulkDeletePatientAttachmentsRequest,
  BulkDeletePatientAttachmentsResponse,
  CreatePatientAttachmentRequest,
  CreatePatientAttachmentResponse,
  DeletePatientAttachmentResponse,
  GeneratePatientAttachmentUploadUrlRequest,
  GeneratePatientAttachmentUploadUrlResponse,
  GetPatientAttachmentCollectionQueryParams,
  GetPatientAttachmentsQueryParams,
  PatientAttachmentListResponse,
  PatientAttachmentsQueryOptions,
  UpdatePatientAttachmentRequest,
  UpdatePatientAttachmentResponse
} from '@/lib/convex/data/patient-attachments/types';
import {
  useMutation as useConvexMutation,
  useConvexMutationRequest
} from '@/lib/convex/hooks';
import { castConvexArgs } from '@/lib/convex/ids';
import { useQuery } from '@tanstack/react-query';
import { useAction } from 'convex/react';
import type { FunctionArgs } from 'convex/server';
import { PATIENT_ATTACHMENTS_PAGE_SIZE } from '@/constants/pages/_app/patient-detail';

export const hooks = {
  useGetPatientAttachments: (
    params: GetPatientAttachmentsQueryParams,
    options?: PatientAttachmentsQueryOptions
  ) => {
    const isEnabled = !!params.patientId && (options?.enabled ?? true);
    const query = useQuery({
      ...patientAttachmentQueries.page(params, isEnabled)
    });

    return {
      ...query,
      isLoading: isEnabled && query.isLoading,
      isPending: isEnabled && query.isPending
    };
  },

  useInfinitePatientAttachments: (
    params: GetPatientAttachmentCollectionQueryParams,
    options?: PatientAttachmentsQueryOptions
  ) => {
    const isEnabled = !!params.patientId && (options?.enabled ?? true);
    const query = useQuery({
      ...patientAttachmentQueries.list(params, isEnabled)
    });
    const liveList = query.data;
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

    return {
      ...query,
      data,
      isLoading: isEnabled && query.isLoading,
      isPending: isEnabled && query.isPending,
      fetchNextPage: async () => {},
      hasNextPage: false,
      isLoadingNextPage: false
    };
  },

  useGetPatientAttachment: (
    attachmentId: string,
    options?: PatientAttachmentsQueryOptions
  ) => {
    const isEnabled = !!attachmentId && (options?.enabled ?? true);
    const query = useQuery({
      ...patientAttachmentQueries.detail(attachmentId, isEnabled)
    });

    return {
      ...query,
      isLoading: isEnabled && query.isLoading,
      isPending: isEnabled && query.isPending
    };
  },

  useGeneratePatientAttachmentUploadUrl: (
    options?: MutationCallbacks<
      GeneratePatientAttachmentUploadUrlResponse,
      GeneratePatientAttachmentUploadUrlRequest,
      void
    >
  ) => {
    const generateUploadUrl = useAction(
      convexApi.patientAttachments.generateUploadUrl
    );

    return useConvexMutationRequest({
      mutation: (body: GeneratePatientAttachmentUploadUrlRequest) =>
        generateUploadUrl(
          castConvexArgs<
            FunctionArgs<typeof convexApi.patientAttachments.generateUploadUrl>
          >(body)
        ),
      ...options
    });
  },

  useCreatePatientAttachment: (
    options?: MutationCallbacks<
      CreatePatientAttachmentResponse,
      CreatePatientAttachmentRequest,
      void
    >
  ) => {
    const confirmUpload = useAction(convexApi.patientAttachments.confirmUpload);

    return useConvexMutationRequest({
      mutation: (body: CreatePatientAttachmentRequest) =>
        confirmUpload(
          castConvexArgs<
            FunctionArgs<typeof convexApi.patientAttachments.confirmUpload>
          >(body)
        ),
      ...options
    });
  },

  useUpdatePatientAttachment: (
    options?: MutationCallbacks<
      UpdatePatientAttachmentResponse,
      {
        attachmentId: string;
        body: UpdatePatientAttachmentRequest;
      },
      void
    >
  ) => {
    const updateAttachment = useConvexMutation(
      convexApi.patientAttachments.update
    );

    return useConvexMutationRequest({
      mutation: ({ attachmentId, body }) =>
        updateAttachment({
          attachmentId,
          ...body
        }),
      ...options
    });
  },

  useDeletePatientAttachment: (
    options?: MutationCallbacks<DeletePatientAttachmentResponse, string, void>
  ) => {
    const deleteAttachment = useConvexMutation(
      convexApi.patientAttachments.remove
    );

    return useConvexMutationRequest({
      mutation: (attachmentId: string) => deleteAttachment({ attachmentId }),
      ...options
    });
  },

  useBulkDeletePatientAttachments: (
    options?: MutationCallbacks<
      BulkDeletePatientAttachmentsResponse,
      BulkDeletePatientAttachmentsRequest,
      undefined
    >
  ) => {
    const deleteAttachment = useConvexMutation(
      convexApi.patientAttachments.remove
    );

    return useConvexMutationRequest({
      mutation: async (body: BulkDeletePatientAttachmentsRequest) => {
        const results = await Promise.allSettled(
          body.attachmentIds.map((attachmentId) =>
            deleteAttachment({ attachmentId })
          )
        );
        const deletedCount = results.filter(
          (result) => result.status === 'fulfilled'
        ).length;

        if (deletedCount !== body.attachmentIds.length) {
          throw new Error('Failed to delete one or more patient attachments');
        }

        return { deletedCount };
      },
      ...options
    });
  }
};

export const patientAttachments = hooks;
