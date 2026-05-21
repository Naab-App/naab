import { getAuthSessionId, getAuthUserId } from '@convex-dev/auth/server';
import { type Infer, v } from 'convex/values';
import { internal } from './_generated/api';
import type { Id } from './_generated/dataModel';
import { action, internalMutation } from './_generated/server';
import {
  clinicMutation,
  clinicQuery,
  requireClinicPermission
} from './functions';
import { AppError, ERROR_CODES } from './lib/errors';
import { buildMeta, clampLimit, clampPage } from './lib/listing';
import { PERMISSIONS } from './lib/rbac/constants';
import {
  headObject,
  presignGetObject,
  presignPutObject,
} from './lib/s3';
import {
  buildPatientAttachmentKey,
  isPatientAttachmentStorageKey
} from './lib/s3Keys';
import { requireAccessiblePatient } from './model/authz/patients';
import { now } from './model/clinical/common';
import { requireAttachment } from './model/clinical/records';
import { assertFileSize } from './model/storage';

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const attachmentRecordValidator = v.object({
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
  updatedAt: v.string()
});

const uploadUrlResultValidator = v.object({
  uploadUrl: v.string(),
  storageId: v.string()
});

const removeAttachmentResultValidator = v.object({
  attachmentId: v.id('patientAttachments')
});

const attachmentListResponseValidator = v.object({
  data: v.array(attachmentRecordValidator),
  meta: v.object({
    total: v.number(),
    page: v.number(),
    limit: v.number(),
    totalPages: v.number(),
    hasNextPage: v.boolean(),
    hasPrevPage: v.boolean()
  })
});

async function getAttachmentReadUrl(storageId: string): Promise<string> {
  return await presignGetObject(storageId);
}

async function toAttachmentRecord(attachment: {
  _id: Id<'patientAttachments'>;
  clinicId: Id<'clinics'>;
  patientId: Id<'patients'>;
  storageId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  notes?: string;
  createdAt: number;
  updatedAt: number;
}) {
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
    url: await getAttachmentReadUrl(attachment.storageId),
    thumbnailUrl: null,
    createdAt: new Date(attachment.createdAt).toISOString(),
    updatedAt: new Date(attachment.updatedAt).toISOString()
  };
}

export const insertAttachment = internalMutation({
  args: {
    clinicId: v.id('clinics'),
    patientId: v.id('patients'),
    storageId: v.string(),
    fileName: v.string(),
    mimeType: v.string(),
    sizeBytes: v.number(),
    notes: v.optional(v.union(v.string(), v.null())),
    uploadedBy: v.id('users')
  },
  returns: attachmentRecordValidator,
  handler: async (ctx, args) => {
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
      updatedAt: timestamp
    });

    const attachment = await ctx.db.get(attachmentId);
    if (!attachment) {
      throw new AppError(ERROR_CODES.PATIENT_ATTACHMENT_NOT_FOUND);
    }

    return await toAttachmentRecord(attachment);
  }
});

export const listForPatient = clinicQuery({
  args: {
    patientId: v.id('patients')
  },
  returns: v.array(attachmentRecordValidator),
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENT_ATTACHMENTS_READ);
    await requireAccessiblePatient(ctx, args.patientId);
    const attachments = await ctx.db
      .query('patientAttachments')
      .withIndex('by_patient', (q) => q.eq('patientId', args.patientId))
      .collect();

    const liveAttachments = attachments
      .filter((attachment) => attachment.deletedAt === undefined)
      .sort((left, right) => right.createdAt - left.createdAt);

    return await Promise.all(
      liveAttachments.map((attachment) => toAttachmentRecord(attachment))
    );
  }
});

export const listPageForPatient = clinicQuery({
  args: {
    patientId: v.id('patients'),
    page: v.optional(v.number()),
    limit: v.optional(v.number())
  },
  returns: attachmentListResponseValidator,
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENT_ATTACHMENTS_READ);
    await requireAccessiblePatient(ctx, args.patientId);
    const page = clampPage(args.page);
    const limit =
      args.limit === undefined && args.page === undefined
        ? Number.MAX_SAFE_INTEGER
        : clampLimit(args.limit, 20);
    const attachments = await ctx.db
      .query('patientAttachments')
      .withIndex('by_patient', (q) => q.eq('patientId', args.patientId))
      .collect();
    const liveAttachments = attachments
      .filter((attachment) => attachment.deletedAt === undefined)
      .sort((left, right) => right.createdAt - left.createdAt);
    const records = await Promise.all(
      liveAttachments.map((attachment) => toAttachmentRecord(attachment))
    );
    const offset = (page - 1) * limit;
    const data =
      limit === Number.MAX_SAFE_INTEGER
        ? records
        : records.slice(offset, offset + limit);
    const metaLimit =
      limit === Number.MAX_SAFE_INTEGER ? Math.max(records.length, 1) : limit;

    return {
      data,
      meta: buildMeta(records.length, page, metaLimit)
    };
  }
});

export const get = clinicQuery({
  args: {
    attachmentId: v.id('patientAttachments')
  },
  returns: attachmentRecordValidator,
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENT_ATTACHMENTS_READ);
    const attachment = await requireAttachment(
      ctx,
      ctx.clinicId,
      args.attachmentId
    );
    await requireAccessiblePatient(ctx, attachment.patientId);

    return await toAttachmentRecord(attachment);
  }
});

export const generateUploadUrl = action({
  args: {
    clinicId: v.optional(v.id('clinics')),
    patientId: v.id('patients'),
    contentType: v.string()
  },
  returns: uploadUrlResultValidator,
  handler: async (ctx, args) => {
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
        patientId: args.patientId
      }
    );

    const key = buildPatientAttachmentKey(clinicId, args.patientId);
    const uploadUrl = await presignPutObject({
      key,
      contentType: args.contentType
    });

    return { uploadUrl, storageId: key };
  }
});

export const confirmUpload = action({
  args: {
    clinicId: v.optional(v.id('clinics')),
    patientId: v.id('patients'),
    storageId: v.string(),
    fileName: v.string(),
    notes: v.optional(v.union(v.string(), v.null()))
  },
  returns: attachmentRecordValidator,
  handler: async (
    ctx,
    args
  ): Promise<Infer<typeof attachmentRecordValidator>> => {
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
        patientId: args.patientId
      }
    );

    if (
      !isPatientAttachmentStorageKey(
        args.storageId,
        clinicId,
        args.patientId
      )
    ) {
      throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
    }

    const head = await headObject(args.storageId);
    assertFileSize(head.contentLength ?? 0, MAX_FILE_SIZE);

    return await ctx.runMutation(internal.patientAttachments.insertAttachment, {
      clinicId,
      patientId: args.patientId,
      storageId: args.storageId,
      fileName: args.fileName,
      mimeType: head.contentType ?? 'application/octet-stream',
      sizeBytes: head.contentLength ?? 0,
      notes: args.notes,
      uploadedBy: userId
    });
  }
});

export const update = clinicMutation({
  args: {
    attachmentId: v.id('patientAttachments'),
    notes: v.optional(v.union(v.string(), v.null()))
  },
  returns: attachmentRecordValidator,
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENT_ATTACHMENTS_UPDATE);
    const attachment = await requireAttachment(
      ctx,
      ctx.clinicId,
      args.attachmentId
    );
    await requireAccessiblePatient(ctx, attachment.patientId);

    await ctx.db.patch(attachment._id, {
      notes: args.notes === null ? undefined : args.notes,
      updatedAt: now()
    });

    const refreshed = await ctx.db.get(attachment._id);
    if (!refreshed) {
      throw new AppError(ERROR_CODES.PATIENT_ATTACHMENT_NOT_FOUND);
    }

    return await toAttachmentRecord(refreshed);
  }
});

export const remove = clinicMutation({
  args: {
    attachmentId: v.id('patientAttachments')
  },
  returns: removeAttachmentResultValidator,
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENT_ATTACHMENTS_DELETE);
    const attachment = await requireAttachment(
      ctx,
      ctx.clinicId,
      args.attachmentId
    );
    await requireAccessiblePatient(ctx, attachment.patientId);

    await ctx.db.patch(attachment._id, {
      deletedAt: now(),
      updatedAt: now()
    });

    await ctx.scheduler.runAfter(0, internal.internal.s3Cleanup.deleteObject, {
      key: attachment.storageId
    });

    return { attachmentId: attachment._id };
  }
});
