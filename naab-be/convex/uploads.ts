import { getAuthSessionId, getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { action } from "./_generated/server";
import { clinicQuery, requireClinicPermission } from "./functions";
import { AppError, ERROR_CODES } from "./lib/errors";
import {
  buildClinicLogoKey,
  buildPatientPhotoKey,
  buildStockImageKey,
  buildUserAvatarKey,
} from "./lib/s3Keys";
import {
  IMMUTABLE_PUBLIC_ASSET_CACHE_CONTROL,
  buildPresignedPutObjectHeaders,
  headObject,
  presignPutObject,
  publicUrlForS3ObjectKey,
  safeDeleteObject,
} from "./lib/s3";
import { PERMISSIONS } from "./lib/rbac/constants";
import {
  ALLOWED_IMAGE_TYPES,
  IMAGE_SIZES,
  MAX_FILE_SIZE,
  MAX_IMAGE_SIZE,
  validateImageHeadMetadata,
} from "./model/storage";

const uploadCategoryValidator = v.union(
  v.literal("patient-photo"),
  v.literal("user-avatar"),
  v.literal("organization-logo"),
  v.literal("stock-image"),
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
      height: v.number(),
    }),
  ),
});

const uploadUrlResultValidator = v.object({
  uploadUrl: v.string(),
  storageId: v.string(),
  uploadHeaders: v.record(v.string(), v.string()),
});

const storedImageResultValidator = v.object({
  storageId: v.union(v.string(), v.null()),
  imageUrl: v.union(v.string(), v.null()),
});

const storedLogoResultValidator = v.object({
  storageId: v.union(v.string(), v.null()),
  logoUrl: v.union(v.string(), v.null()),
});

const storedPhotoResultValidator = v.object({
  storageId: v.union(v.string(), v.null()),
  photoUrl: v.union(v.string(), v.null()),
});

const deletedStorageResultValidator = v.object({
  storageId: v.string(),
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
      imageSizes: IMAGE_SIZES,
    };
  },
});

export const generateUploadUrl = action({
  args: {
    clinicId: v.optional(v.id("clinics")),
    category: uploadCategoryValidator,
    contentType: v.string(),
    patientId: v.optional(v.id("patients")),
  },
  returns: uploadUrlResultValidator,
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new AppError(ERROR_CODES.UNAUTHENTICATED);
    }
    const authSessionId = await getAuthSessionId(ctx);

    let clinicId: Id<"clinics">;

    switch (args.category) {
      case "patient-photo": {
        if (!args.patientId) {
          throw new AppError(ERROR_CODES.INTERNAL);
        }
        const scoped = await ctx.runQuery(
          internal.internal.actionContext.requirePatientUpdateAccessForAction,
          {
            userId,
            authSessionId: authSessionId ?? null,
            clinicIdArg: args.clinicId,
            patientId: args.patientId,
          },
        );
        clinicId = scoped.clinicId;
        break;
      }
      case "stock-image": {
        const scoped = await ctx.runQuery(
          internal.internal.actionContext.requireStockUploadAccess,
          {
            userId,
            authSessionId: authSessionId ?? null,
            clinicIdArg: args.clinicId,
          },
        );
        clinicId = scoped.clinicId;
        break;
      }
      case "user-avatar":
      case "organization-logo": {
        const scoped = await ctx.runQuery(
          internal.internal.actionContext.requireClinicPermissionForAction,
          {
            userId,
            authSessionId: authSessionId ?? null,
            clinicIdArg: args.clinicId,
            permission: PERMISSIONS.UPLOADS_CREATE,
          },
        );
        clinicId = scoped.clinicId;
        break;
      }
      default: {
        throw new AppError(ERROR_CODES.INTERNAL);
      }
    }

    let key: string;
    switch (args.category) {
      case "patient-photo": {
        key = buildPatientPhotoKey(clinicId, args.patientId!, args.contentType);
        break;
      }
      case "user-avatar": {
        key = buildUserAvatarKey(clinicId, userId, args.contentType);
        break;
      }
      case "organization-logo": {
        key = buildClinicLogoKey(clinicId, args.contentType);
        break;
      }
      case "stock-image": {
        key = buildStockImageKey(clinicId, args.contentType);
        break;
      }
      default: {
        throw new AppError(ERROR_CODES.INTERNAL);
      }
    }

    const uploadOptions = {
      key,
      contentType: args.contentType,
      cacheControl: IMMUTABLE_PUBLIC_ASSET_CACHE_CONTROL,
    };
    const uploadUrl = await presignPutObject(uploadOptions);

    return {
      uploadUrl,
      storageId: key,
      uploadHeaders: buildPresignedPutObjectHeaders(uploadOptions),
    };
  },
});

export const deleteFile = action({
  args: {
    clinicId: v.optional(v.id("clinics")),
    storageId: v.string(),
  },
  returns: deletedStorageResultValidator,
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new AppError(ERROR_CODES.UNAUTHENTICATED);
    }
    const authSessionId = await getAuthSessionId(ctx);

    await ctx.runQuery(internal.internal.actionContext.requireClinicPermissionForAction, {
      userId,
      authSessionId: authSessionId ?? null,
      clinicIdArg: args.clinicId,
      permission: PERMISSIONS.UPLOADS_DELETE,
    });

    await safeDeleteObject(args.storageId);

    return { storageId: args.storageId };
  },
});

export const saveCurrentUserAvatar = action({
  args: {
    clinicId: v.optional(v.id("clinics")),
    storageId: v.string(),
  },
  returns: storedImageResultValidator,
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new AppError(ERROR_CODES.UNAUTHENTICATED);
    }
    const authSessionId = await getAuthSessionId(ctx);

    await ctx.runQuery(internal.internal.actionContext.requireClinicPermissionForAction, {
      userId,
      authSessionId: authSessionId ?? null,
      clinicIdArg: args.clinicId,
      permission: PERMISSIONS.UPLOADS_CREATE,
    });

    const head = await headObject(args.storageId);
    validateImageHeadMetadata(head.contentType, head.contentLength);

    const imageUrl = publicUrlForS3ObjectKey(args.storageId);
    if (!imageUrl) {
      throw new AppError(ERROR_CODES.INTERNAL);
    }

    const previousKey = await ctx.runQuery(
      internal.internal.uploadsActions.getUserImageStorageKey,
      { userId },
    );

    await ctx.runMutation(internal.internal.uploadsActions.applyUserAvatar, {
      userId,
      image: imageUrl,
      imageStorageId: args.storageId,
    });

    await safeDeleteObject(previousKey);

    return {
      storageId: args.storageId,
      imageUrl,
    };
  },
});

export const removeCurrentUserAvatar = action({
  args: {
    clinicId: v.optional(v.id("clinics")),
  },
  returns: storedImageResultValidator,
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new AppError(ERROR_CODES.UNAUTHENTICATED);
    }
    const authSessionId = await getAuthSessionId(ctx);

    await ctx.runQuery(internal.internal.actionContext.requireClinicPermissionForAction, {
      userId,
      authSessionId: authSessionId ?? null,
      clinicIdArg: args.clinicId,
      permission: PERMISSIONS.UPLOADS_DELETE,
    });

    const previousKey = await ctx.runQuery(
      internal.internal.uploadsActions.getUserImageStorageKey,
      { userId },
    );

    await ctx.runMutation(internal.internal.uploadsActions.clearUserAvatar, {
      userId,
    });

    await safeDeleteObject(previousKey);

    return {
      storageId: null,
      imageUrl: null,
    };
  },
});

export const saveClinicLogo = action({
  args: {
    clinicId: v.optional(v.id("clinics")),
    storageId: v.string(),
  },
  returns: storedLogoResultValidator,
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new AppError(ERROR_CODES.UNAUTHENTICATED);
    }
    const authSessionId = await getAuthSessionId(ctx);

    const gate = await ctx.runQuery(
      internal.internal.actionContext.requireClinicPermissionForAction,
      {
        userId,
        authSessionId: authSessionId ?? null,
        clinicIdArg: args.clinicId,
        permission: PERMISSIONS.UPLOADS_CREATE,
      },
    );

    if (!gate.isOwner) {
      throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
    }

    const clinic = await ctx.runQuery(internal.internal.uploadsActions.getClinicForPatch, {
      clinicId: gate.clinicId,
    });
    if (!clinic) {
      throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
    }

    const head = await headObject(args.storageId);
    validateImageHeadMetadata(head.contentType, head.contentLength);

    const logoUrl = publicUrlForS3ObjectKey(args.storageId);
    if (!logoUrl) {
      throw new AppError(ERROR_CODES.INTERNAL);
    }

    const previousKey = clinic.logoStorageId;

    await ctx.runMutation(internal.internal.uploadsActions.applyClinicLogo, {
      clinicId: gate.clinicId,
      logo: logoUrl,
      logoStorageId: args.storageId,
    });

    await safeDeleteObject(previousKey);

    return {
      storageId: args.storageId,
      logoUrl,
    };
  },
});

export const removeClinicLogo = action({
  args: {
    clinicId: v.optional(v.id("clinics")),
  },
  returns: storedLogoResultValidator,
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new AppError(ERROR_CODES.UNAUTHENTICATED);
    }
    const authSessionId = await getAuthSessionId(ctx);

    const gate = await ctx.runQuery(
      internal.internal.actionContext.requireClinicPermissionForAction,
      {
        userId,
        authSessionId: authSessionId ?? null,
        clinicIdArg: args.clinicId,
        permission: PERMISSIONS.UPLOADS_DELETE,
      },
    );

    if (!gate.isOwner) {
      throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
    }

    const clinic = await ctx.runQuery(internal.internal.uploadsActions.getClinicForPatch, {
      clinicId: gate.clinicId,
    });
    if (!clinic) {
      throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
    }

    const previousKey = clinic.logoStorageId;

    await ctx.runMutation(internal.internal.uploadsActions.clearClinicLogo, {
      clinicId: gate.clinicId,
    });

    await safeDeleteObject(previousKey);

    return {
      storageId: null,
      logoUrl: null,
    };
  },
});

export const savePatientPhoto = action({
  args: {
    clinicId: v.optional(v.id("clinics")),
    patientId: v.id("patients"),
    storageId: v.string(),
  },
  returns: storedPhotoResultValidator,
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new AppError(ERROR_CODES.UNAUTHENTICATED);
    }
    const authSessionId = await getAuthSessionId(ctx);

    const { clinicId } = await ctx.runQuery(
      internal.internal.actionContext.requirePatientUpdateAccessForAction,
      {
        userId,
        authSessionId: authSessionId ?? null,
        clinicIdArg: args.clinicId,
        patientId: args.patientId,
      },
    );

    const patient = await ctx.runQuery(internal.internal.uploadsActions.getPatientForPatch, {
      clinicId,
      patientId: args.patientId,
    });
    if (!patient) {
      throw new AppError(ERROR_CODES.PATIENT_NOT_FOUND);
    }

    const head = await headObject(args.storageId);
    validateImageHeadMetadata(head.contentType, head.contentLength);

    const photoUrl = publicUrlForS3ObjectKey(args.storageId);
    if (!photoUrl) {
      throw new AppError(ERROR_CODES.INTERNAL);
    }

    const previousKey = patient.photoStorageId;

    await ctx.runMutation(internal.internal.uploadsActions.applyPatientPhoto, {
      patientId: args.patientId,
      photoUrl,
      photoStorageId: args.storageId,
    });

    await safeDeleteObject(previousKey);

    return {
      storageId: args.storageId,
      photoUrl,
    };
  },
});

export const removePatientPhoto = action({
  args: {
    clinicId: v.optional(v.id("clinics")),
    patientId: v.id("patients"),
  },
  returns: storedPhotoResultValidator,
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new AppError(ERROR_CODES.UNAUTHENTICATED);
    }
    const authSessionId = await getAuthSessionId(ctx);

    const { clinicId } = await ctx.runQuery(
      internal.internal.actionContext.requirePatientUpdateAccessForAction,
      {
        userId,
        authSessionId: authSessionId ?? null,
        clinicIdArg: args.clinicId,
        patientId: args.patientId,
      },
    );

    const patient = await ctx.runQuery(internal.internal.uploadsActions.getPatientForPatch, {
      clinicId,
      patientId: args.patientId,
    });
    if (!patient) {
      throw new AppError(ERROR_CODES.PATIENT_NOT_FOUND);
    }

    const previousKey = patient.photoStorageId;

    await ctx.runMutation(internal.internal.uploadsActions.clearPatientPhoto, {
      patientId: args.patientId,
    });

    await safeDeleteObject(previousKey);

    return {
      storageId: null,
      photoUrl: null,
    };
  },
});
