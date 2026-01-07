import {
  type UseMutationOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

import { patientAttachmentsKeys } from './keys';
import {
  createPatientAttachmentFn,
  deletePatientAttachmentFn,
  getPatientAttachmentFn,
  getPatientAttachmentsFn,
  updatePatientAttachmentFn
} from './requests';
import type {
  CreatePatientAttachmentRequest,
  CreatePatientAttachmentResponse,
  GetPatientAttachmentsQueryParams,
  PatientAttachmentsQueryOptions,
  UpdatePatientAttachmentRequest,
  UpdatePatientAttachmentResponse
} from './types';

const STALE_TIME = 1000 * 60 * 5;

export const patientAttachments = {
  useGetPatientAttachments: (
    params: GetPatientAttachmentsQueryParams,
    options?: PatientAttachmentsQueryOptions<
      Awaited<ReturnType<typeof getPatientAttachmentsFn>>
    >
  ) => {
    return useQuery({
      queryKey: patientAttachmentsKeys.list(params),
      queryFn: () => getPatientAttachmentsFn(params),
      enabled: !!params.patientId,
      staleTime: STALE_TIME,
      ...options
    });
  },

  useGetPatientAttachment: (
    attachmentId: string,
    options?: PatientAttachmentsQueryOptions<
      Awaited<ReturnType<typeof getPatientAttachmentFn>>
    >
  ) => {
    return useQuery({
      queryKey: patientAttachmentsKeys.detail(attachmentId),
      queryFn: () => getPatientAttachmentFn(attachmentId),
      enabled: !!attachmentId,
      staleTime: STALE_TIME,
      ...options
    });
  },

  useCreatePatientAttachment: (
    options?: UseMutationOptions<
      CreatePatientAttachmentResponse,
      Error,
      CreatePatientAttachmentRequest
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: patientAttachmentsKeys.create,
      mutationFn: createPatientAttachmentFn,
      onSuccess: (data, variables, context, mutationCtx) => {
        queryClient.invalidateQueries({
          queryKey: patientAttachmentsKeys.byPatient(variables.patientId)
        });
        queryClient.invalidateQueries({
          queryKey: patientAttachmentsKeys.lists()
        });
        options?.onSuccess?.(data, variables, context, mutationCtx);
      },
      ...options
    });
  },

  useUpdatePatientAttachment: (
    options?: UseMutationOptions<
      UpdatePatientAttachmentResponse,
      Error,
      { attachmentId: string; body: UpdatePatientAttachmentRequest }
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: patientAttachmentsKeys.update,
      mutationFn: ({ attachmentId, body }) =>
        updatePatientAttachmentFn(attachmentId, body),
      onSuccess: (data, variables, context, mutationCtx) => {
        queryClient.invalidateQueries({
          queryKey: patientAttachmentsKeys.detail(variables.attachmentId)
        });
        queryClient.invalidateQueries({
          queryKey: patientAttachmentsKeys.lists()
        });
        options?.onSuccess?.(data, variables, context, mutationCtx);
      },
      ...options
    });
  },

  useDeletePatientAttachment: (
    options?: UseMutationOptions<void, Error, { attachmentId: string; patientId: string }>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: patientAttachmentsKeys.delete,
      mutationFn: ({ attachmentId }) => deletePatientAttachmentFn(attachmentId),
      onSuccess: (data, variables, context, mutationCtx) => {
        queryClient.invalidateQueries({
          queryKey: patientAttachmentsKeys.byPatient(variables.patientId)
        });
        queryClient.invalidateQueries({
          queryKey: patientAttachmentsKeys.lists()
        });
        queryClient.removeQueries({
          queryKey: patientAttachmentsKeys.detail(variables.attachmentId)
        });
        options?.onSuccess?.(data, variables, context, mutationCtx);
      },
      ...options
    });
  }
};
