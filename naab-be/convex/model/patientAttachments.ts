import { getAuthSessionId, getAuthUserId } from '@convex-dev/auth/server';
import { type Infer, v } from 'convex/values';
import { internal } from '../_generated/api';
import type { Doc, Id } from '../_generated/dataModel';
import type { ActionCtx, MutationCtx, QueryCtx } from '../_generated/server';
import type { ClinicMutationCtx, ClinicQueryCtx } from '../functions';
import { AppError, ERROR_CODES } from '../lib/errors';
import { buildMeta, clampLimit, clampPage, listMetaValidator } from '../lib/listing';
import {
  headObject,
  presignGetObject,
  presignPutObject,
} from '../lib/s3';
import {
  buildPatientAttachmentKey,
  isPatientAttachmentStorageKey,
} from '../lib/s3Keys';
import { requireAccessiblePatient } from './authz/patients';
import { now } from '../lib/time';
import { requireAttachment } from './clinical/records';
import { assertFileSize } from './storage';

export const MAX_PATIENT_ATTACHMENT_BYTES = 10 * 1024 * 1024;

export const attachmentRecordValidator = v.object({
  id: v.id('patientAttachments'),
  patientId: v.id('patients'),
  organizationId: v.id('clinics'),
  key: v.string(),
  filename: v.string(),
  contentType: v.string(),
  size: v.number(),
  thumbnailKey: v.union(v.string(), v.null()),
  notes: v.union(v.string(), v.null()),
  url: v.union(v.string(), v.null()),
  thumbnailUrl: v.union(v.string(), v.null()),
  createdAt: v.string(),
  updatedAt: v.string(),
});

export const uploadUrlResultValidator = v.object({
  uploadUrl: v.string(),
  storageId: v.string(),
});

export const removeAttachmentResultValidator = v.object({
  attachmentId: v.id('patientAttachments'),
});

export const attachmentListResponseValidator = v.object({
  data: v.array(attachmentRecordValidator),
  meta: listMetaValidator,
});

type AttachmentCtx = Pick<QueryCtx, 'db'> | Pick<MutationCtx, 'db'>;

async function toAttachmentRecord(attachment: Doc<'patientAttachments'>) {
  return {
    id: attachment._id,
    patientId: attachment.patientId,
    organizationId: attachment.clinicId,
    key: attachment.storageId,
    filename: attachment.fileName,
    contentType: attachment.mimeType,
    size: attachment.sizeBytes,
    thumbnailKey: null,
    notes: attachment.notes ?? null,
    url: await presignGetObject(attachment.storageId),
    thumbnailUrl: null,
    createdAt: new Date(attachment.createdAt).toISOString(),
    updatedAt: new Date(attachment.updatedAt).toISOString(),
  };
}

async function listLiveAttachmentDocs(
  ctx: AttachmentCtx,
  patientId: Id<'patients'>
): Promise<Doc<'patientAttachments'>[]> {
  const attachments = await ctx.db
    .query('patientAttachments')
    .withIndex('by_patient', (q) => q.eq('patientId', patientId))
    .collect();

  return attachments
    .filter((attachment) => attachment.deletedAt === undefined)
    .sort((left, right) => right.createdAt - left.createdAt);
}

async function listAttachmentRecords(
  ctx: AttachmentCtx,
  patientId: Id<'patients'>
) {
  const liveAttachments = await listLiveAttachmentDocs(ctx, patientId);

  return Promise.all(
    liveAttachments.map((attachment) => toAttachmentRecord(attachment))
  );
}

async function resolveCreateAccess(
  ctx: ActionCtx,
  args: {
    clinicId?: Id<'clinics'>;
    patientId: Id<'patients'>;
  }
): Promise<{ userId: Id<'users'>; clinicId: Id<'clinics'> }> {
  const userId = await getAuthUserId(ctx);
  if (!userId) {
    throw new AppError(ERROR_CODES.UNAUTHENTICATED);
  }

  const authSessionId = await getAuthSessionId(ctx);
  const { clinicId } = await ctx.runQuery(
    internal.internal.actionContext.requirePatientAttachmentCreateAccess,
    {
      userId,
      authSessionId: authSessionId ?? null,
      clinicIdArg: args.clinicId,
      patientId: args.patientId,
    }
  );

  return { userId, clinicId };
}

export async function insertPatientAttachment(
  ctx: MutationCtx,
  args: {
    clinicId: Id<'clinics'>;
    patientId: Id<'patients'>;
    storageId: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    notes?: string | null;
    uploadedBy: Id<'users'>;
  }
) {
  const timestamp = now();
  const attachmentId = await ctx.db.insert('patientAttachments', {
    clinicId: args.clinicId,
    patientId: args.patientId,
    storageId: args.storageId,
    fileName: args.fileName,
    mimeType: args.mimeType,
    sizeBytes: args.sizeBytes,
    notes: args.notes ?? undefined,
    uploadedBy: args.uploadedBy,
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  const attachment = await ctx.db.get(attachmentId);
  if (!attachment) {
    throw new AppError(ERROR_CODES.PATIENT_ATTACHMENT_NOT_FOUND);
  }

  return toAttachmentRecord(attachment);
}

export async function listAttachmentsForPatient(
  ctx: ClinicQueryCtx,
  patientId: Id<'patients'>
) {
  await requireAccessiblePatient(ctx, patientId);

  return listAttachmentRecords(ctx, patientId);
}

export async function listAttachmentPageForPatient(
  ctx: ClinicQueryCtx,
  args: {
    patientId: Id<'patients'>;
    page?: number;
    limit?: number;
  }
) {
  await requireAccessiblePatient(ctx, args.patientId);
  const page = clampPage(args.page);
  const limit =
    args.limit === undefined && args.page === undefined
      ? Number.MAX_SAFE_INTEGER
      : clampLimit(args.limit, 20);
  const records = await listAttachmentRecords(ctx, args.patientId);
  const offset = (page - 1) * limit;
  const data =
    limit === Number.MAX_SAFE_INTEGER
      ? records
      : records.slice(offset, offset + limit);
  const metaLimit =
    limit === Number.MAX_SAFE_INTEGER ? Math.max(records.length, 1) : limit;

  return {
    data,
    meta: buildMeta(records.length, page, metaLimit),
  };
}

export async function getAttachmentRecord(
  ctx: ClinicQueryCtx,
  attachmentId: Id<'patientAttachments'>
) {
  const attachment = await requireAttachment(ctx, ctx.clinicId, attachmentId);
  await requireAccessiblePatient(ctx, attachment.patientId);

  return toAttachmentRecord(attachment);
}

export async function generatePatientAttachmentUploadUrl(
  ctx: ActionCtx,
  args: {
    clinicId?: Id<'clinics'>;
    patientId: Id<'patients'>;
    contentType: string;
  }
) {
  const { clinicId } = await resolveCreateAccess(ctx, args);
  const key = buildPatientAttachmentKey(clinicId, args.patientId);
  const uploadUrl = await presignPutObject({
    key,
    contentType: args.contentType,
  });

  return { uploadUrl, storageId: key };
}

export async function confirmPatientAttachmentUpload(
  ctx: ActionCtx,
  args: {
    clinicId?: Id<'clinics'>;
    patientId: Id<'patients'>;
    storageId: string;
    fileName: string;
    notes?: string | null;
  }
): Promise<Infer<typeof attachmentRecordValidator>> {
  const { userId, clinicId } = await resolveCreateAccess(ctx, args);

  if (
    !isPatientAttachmentStorageKey(args.storageId, clinicId, args.patientId)
  ) {
    throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
  }

  const head = await headObject(args.storageId);
  assertFileSize(head.contentLength ?? 0, MAX_PATIENT_ATTACHMENT_BYTES);

  return ctx.runMutation(internal.patientAttachments.insertAttachment, {
    clinicId,
    patientId: args.patientId,
    storageId: args.storageId,
    fileName: args.fileName,
    mimeType: head.contentType ?? 'application/octet-stream',
    sizeBytes: head.contentLength ?? 0,
    notes: args.notes,
    uploadedBy: userId,
  });
}

export async function updatePatientAttachment(
  ctx: ClinicMutationCtx,
  args: {
    attachmentId: Id<'patientAttachments'>;
    notes?: string | null;
  }
) {
  const attachment = await requireAttachment(
    ctx,
    ctx.clinicId,
    args.attachmentId
  );
  await requireAccessiblePatient(ctx, attachment.patientId);

  const updatedAt = now();
  await ctx.db.patch(attachment._id, {
    notes: args.notes === null ? undefined : args.notes,
    updatedAt,
  });

  return toAttachmentRecord({
    ...attachment,
    notes: args.notes === null ? undefined : args.notes ?? attachment.notes,
    updatedAt,
  });
}

export async function removePatientAttachment(
  ctx: ClinicMutationCtx,
  attachmentId: Id<'patientAttachments'>
) {
  const attachment = await requireAttachment(ctx, ctx.clinicId, attachmentId);
  await requireAccessiblePatient(ctx, attachment.patientId);

  const updatedAt = now();
  await ctx.db.patch(attachment._id, {
    deletedAt: updatedAt,
    updatedAt,
  });

  await ctx.scheduler.runAfter(
    0,
    internal.internal.uploadsActions.deleteStoredObject,
    { key: attachment.storageId },
  );

  return { attachmentId: attachment._id };
}
