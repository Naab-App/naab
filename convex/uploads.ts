import { v } from 'convex/values';
import { clinicMutation, clinicQuery, requireClinicPermission } from './functions';
import { AppError, ERROR_CODES } from './lib/errors';
import { PERMISSIONS } from './lib/rbac/constants';
import { now } from './model/clinical/common';
import { requirePatient } from './model/clinical/records';
import {
  ALLOWED_IMAGE_TYPES,
  IMAGE_SIZES,
  MAX_FILE_SIZE,
  MAX_IMAGE_SIZE,
  safeDeleteStorage,
  validateStoredImage
} from './model/storage';

const uploadCategoryValidator = v.union(
  v.literal('patient-photo'),
  v.literal('user-avatar'),
  v.literal('organization-logo'),
  v.literal('stock-image')
);

const uploadConfigValidator = v.object({
  enabled: v.boolean(),
  maxFileSize: v.number(),
  maxImageSize: v.number(),
  allowedImageTypes: v.array(v.string()),
  imageSizes: v.record(
    v.string(),
    v.object({
      width: v.number(),
      height: v.number()
    })
  )
});

const uploadUrlResultValidator = v.object({
  uploadUrl: v.string()
});

const storedImageResultValidator = v.object({
  storageId: v.union(v.id('_storage'), v.null()),
  imageUrl: v.union(v.string(), v.null())
});

const storedLogoResultValidator = v.object({
  storageId: v.union(v.id('_storage'), v.null()),
  logoUrl: v.union(v.string(), v.null())
});

const storedPhotoResultValidator = v.object({
  storageId: v.union(v.id('_storage'), v.null()),
  photoUrl: v.union(v.string(), v.null())
});

const deletedStorageResultValidator = v.object({
  storageId: v.id('_storage')
});

export const getConfig = clinicQuery({
  args: {},
  returns: uploadConfigValidator,
  handler: async (ctx) => {
    requireClinicPermission(ctx, PERMISSIONS.UPLOADS_READ);

    return {
      enabled: true,
      maxFileSize: MAX_FILE_SIZE,
      maxImageSize: MAX_IMAGE_SIZE,
      allowedImageTypes: [...ALLOWED_IMAGE_TYPES],
      imageSizes: IMAGE_SIZES
    };
  }
});

export const generateUploadUrl = clinicMutation({
  args: {
    category: uploadCategoryValidator
  },
  returns: uploadUrlResultValidator,
  handler: async (ctx) => {
    requireClinicPermission(ctx, PERMISSIONS.UPLOADS_CREATE);

    return {
      uploadUrl: await ctx.storage.generateUploadUrl()
    };
  }
});

export const deleteFile = clinicMutation({
  args: {
    storageId: v.id('_storage')
  },
  returns: deletedStorageResultValidator,
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.UPLOADS_DELETE);
    await safeDeleteStorage(ctx, args.storageId);

    return { storageId: args.storageId };
  }
});

export const saveCurrentUserAvatar = clinicMutation({
  args: {
    storageId: v.id('_storage')
  },
  returns: storedImageResultValidator,
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.UPLOADS_CREATE);
    const nextImage = await validateStoredImage(ctx, args.storageId);

    await safeDeleteStorage(ctx, ctx.currentUser.imageStorageId);

    await ctx.db.patch(ctx.userId, {
      image: nextImage.url,
      imageStorageId: args.storageId
    });

    return {
      storageId: args.storageId,
      imageUrl: nextImage.url
    };
  }
});

export const removeCurrentUserAvatar = clinicMutation({
  args: {},
  returns: storedImageResultValidator,
  handler: async (ctx) => {
    requireClinicPermission(ctx, PERMISSIONS.UPLOADS_DELETE);
    await safeDeleteStorage(ctx, ctx.currentUser.imageStorageId);

    await ctx.db.patch(ctx.userId, {
      image: undefined,
      imageStorageId: undefined
    });

    return {
      storageId: null,
      imageUrl: null
    };
  }
});

export const saveClinicLogo = clinicMutation({
  args: {
    storageId: v.id('_storage')
  },
  returns: storedLogoResultValidator,
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.UPLOADS_CREATE);
    if (!ctx.isOwner) {
      throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
    }

    const clinic = await ctx.db.get(ctx.clinicId);
    if (!clinic) {
      throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
    }

    const nextLogo = await validateStoredImage(ctx, args.storageId);
    await safeDeleteStorage(ctx, clinic.logoStorageId);

    await ctx.db.patch(ctx.clinicId, {
      logo: nextLogo.url,
      logoStorageId: args.storageId,
      updatedAt: now()
    });

    return {
      storageId: args.storageId,
      logoUrl: nextLogo.url
    };
  }
});

export const removeClinicLogo = clinicMutation({
  args: {},
  returns: storedLogoResultValidator,
  handler: async (ctx) => {
    requireClinicPermission(ctx, PERMISSIONS.UPLOADS_DELETE);
    if (!ctx.isOwner) {
      throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
    }

    const clinic = await ctx.db.get(ctx.clinicId);
    if (!clinic) {
      throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
    }

    await safeDeleteStorage(ctx, clinic.logoStorageId);

    await ctx.db.patch(ctx.clinicId, {
      logo: undefined,
      logoStorageId: undefined,
      updatedAt: now()
    });

    return {
      storageId: null,
      logoUrl: null
    };
  }
});

export const savePatientPhoto = clinicMutation({
  args: {
    patientId: v.id('patients'),
    storageId: v.id('_storage')
  },
  returns: storedPhotoResultValidator,
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENTS_UPDATE);
    const patient = await requirePatient(ctx, ctx.clinicId, args.patientId);
    const nextPhoto = await validateStoredImage(ctx, args.storageId);

    await safeDeleteStorage(ctx, patient.photoStorageId);

    await ctx.db.patch(patient._id, {
      photoUrl: nextPhoto.url,
      photoStorageId: args.storageId,
      updatedAt: now()
    });

    return {
      storageId: args.storageId,
      photoUrl: nextPhoto.url
    };
  }
});

export const removePatientPhoto = clinicMutation({
  args: {
    patientId: v.id('patients')
  },
  returns: storedPhotoResultValidator,
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENTS_UPDATE);
    const patient = await requirePatient(ctx, ctx.clinicId, args.patientId);

    await safeDeleteStorage(ctx, patient.photoStorageId);

    await ctx.db.patch(patient._id, {
      photoUrl: undefined,
      photoStorageId: undefined,
      updatedAt: now()
    });

    return {
      storageId: null,
      photoUrl: null
    };
  }
});
