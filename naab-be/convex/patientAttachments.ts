import { v } from 'convex/values';
import { action, internalMutation } from './_generated/server';
import {
  clinicMutation,
  clinicQuery,
  requireClinicPermission,
} from './functions';
import { PERMISSIONS } from './lib/rbac/constants';
import {
  attachmentListResponseValidator,
  attachmentRecordValidator,
  confirmPatientAttachmentUpload,
  generatePatientAttachmentUploadUrl,
  getAttachmentRecord,
  insertPatientAttachment,
  listAttachmentPageForPatient,
  listAttachmentsForPatient,
  removeAttachmentResultValidator,
  removePatientAttachment,
  updatePatientAttachment,
  uploadUrlResultValidator,
} from './model/patientAttachments';

export const insertAttachment = internalMutation({
  args: {
    clinicId: v.id('clinics'),
    patientId: v.id('patients'),
    storageId: v.string(),
    fileName: v.string(),
    mimeType: v.string(),
    sizeBytes: v.number(),
    notes: v.optional(v.union(v.string(), v.null())),
    uploadedBy: v.id('users'),
  },
  returns: attachmentRecordValidator,
  handler: async (ctx, args) => insertPatientAttachment(ctx, args),
});

export const listForPatient = clinicQuery({
  args: {
    patientId: v.id('patients'),
  },
  returns: v.array(attachmentRecordValidator),
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENT_ATTACHMENTS_READ);
    return listAttachmentsForPatient(ctx, args.patientId);
  },
});

export const listPageForPatient = clinicQuery({
  args: {
    patientId: v.id('patients'),
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
  },
  returns: attachmentListResponseValidator,
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENT_ATTACHMENTS_READ);
    return listAttachmentPageForPatient(ctx, args);
  },
});

export const get = clinicQuery({
  args: {
    attachmentId: v.id('patientAttachments'),
  },
  returns: attachmentRecordValidator,
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENT_ATTACHMENTS_READ);
    return getAttachmentRecord(ctx, args.attachmentId);
  },
});

export const generateUploadUrl = action({
  args: {
    clinicId: v.optional(v.id('clinics')),
    patientId: v.id('patients'),
    contentType: v.string(),
  },
  returns: uploadUrlResultValidator,
  handler: async (ctx, args) => generatePatientAttachmentUploadUrl(ctx, args),
});

export const confirmUpload = action({
  args: {
    clinicId: v.optional(v.id('clinics')),
    patientId: v.id('patients'),
    storageId: v.string(),
    fileName: v.string(),
    notes: v.optional(v.union(v.string(), v.null())),
  },
  returns: attachmentRecordValidator,
  handler: async (ctx, args) => confirmPatientAttachmentUpload(ctx, args),
});

export const update = clinicMutation({
  args: {
    attachmentId: v.id('patientAttachments'),
    notes: v.optional(v.union(v.string(), v.null())),
  },
  returns: attachmentRecordValidator,
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENT_ATTACHMENTS_UPDATE);
    return updatePatientAttachment(ctx, args);
  },
});

export const remove = clinicMutation({
  args: {
    attachmentId: v.id('patientAttachments'),
  },
  returns: removeAttachmentResultValidator,
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENT_ATTACHMENTS_DELETE);
    return removePatientAttachment(ctx, args.attachmentId);
  },
});
