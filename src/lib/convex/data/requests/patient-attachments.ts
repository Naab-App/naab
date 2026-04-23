import { api as convexApi } from '@/lib/convex/api';
import { castConvexArgs } from '@/lib/convex/cast-convex-args';
import { convexClient } from '@/lib/convex/client';
import type { FunctionArgs } from 'convex/server';
import type {
  BulkDeletePatientAttachmentsRequest,
  BulkDeletePatientAttachmentsResponse,
  CreatePatientAttachmentRequest,
  CreatePatientAttachmentResponse,
  GetPatientAttachmentsQueryParams,
  PatientAttachmentListResponse,
  PatientAttachmentResponse,
  UpdatePatientAttachmentRequest,
  UpdatePatientAttachmentResponse
} from '@/lib/convex/api';

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

async function getPatientAttachmentsFn(
  params: GetPatientAttachmentsQueryParams
): Promise<PatientAttachmentListResponse> {
  return await requireConvexClient().query(
    convexApi.patientAttachments.listPageForPatient,
    castConvexArgs<
      FunctionArgs<typeof convexApi.patientAttachments.listPageForPatient>
    >({
      patientId: params.patientId,
      page: params.page,
      limit: params.limit
    })
  );
}

async function getPatientAttachmentFn(
  attachmentId: string
): Promise<PatientAttachmentResponse> {
  return await requireConvexClient().query(
    convexApi.patientAttachments.get,
    castConvexArgs<FunctionArgs<typeof convexApi.patientAttachments.get>>({
      attachmentId
    })
  );
}

async function createPatientAttachmentFn(
  body: CreatePatientAttachmentRequest
): Promise<CreatePatientAttachmentResponse> {
  return await requireConvexClient().mutation(
    convexApi.patientAttachments.confirmUpload,
    castConvexArgs<
      FunctionArgs<typeof convexApi.patientAttachments.confirmUpload>
    >({
      patientId: body.patientId,
      storageId: body.storageId,
      fileName: body.filename,
      notes: body.notes ?? undefined
    })
  );
}

async function updatePatientAttachmentFn(
  attachmentId: string,
  body: UpdatePatientAttachmentRequest
): Promise<UpdatePatientAttachmentResponse> {
  return await requireConvexClient().mutation(
    convexApi.patientAttachments.update,
    castConvexArgs<FunctionArgs<typeof convexApi.patientAttachments.update>>({
      attachmentId,
      notes: body.notes
    })
  );
}

async function deletePatientAttachmentFn(attachmentId: string): Promise<void> {
  await requireConvexClient().mutation(
    convexApi.patientAttachments.remove,
    castConvexArgs<FunctionArgs<typeof convexApi.patientAttachments.remove>>({
      attachmentId
    })
  );
}

async function bulkDeletePatientAttachmentsFn(
  body: BulkDeletePatientAttachmentsRequest
): Promise<BulkDeletePatientAttachmentsResponse> {
  const results = await Promise.allSettled(
    body.attachmentIds.map((attachmentId) =>
      deletePatientAttachmentFn(attachmentId)
    )
  );
  const deletedCount = results.filter(
    (result) => result.status === 'fulfilled'
  ).length;

  if (deletedCount !== body.attachmentIds.length) {
    throw new Error('Failed to delete one or more patient attachments');
  }

  return { deletedCount };
}

export const functions = {
  getPatientAttachments: getPatientAttachmentsFn,
  getPatientAttachment: getPatientAttachmentFn,
  createPatientAttachment: createPatientAttachmentFn,
  updatePatientAttachment: updatePatientAttachmentFn,
  deletePatientAttachment: deletePatientAttachmentFn,
  bulkDeletePatientAttachments: bulkDeletePatientAttachmentsFn
};

export {
  getPatientAttachmentsFn,
  getPatientAttachmentFn,
  createPatientAttachmentFn,
  updatePatientAttachmentFn,
  deletePatientAttachmentFn,
  bulkDeletePatientAttachmentsFn
};
