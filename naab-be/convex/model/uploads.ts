import { getAuthSessionId, getAuthUserId } from "@convex-dev/auth/server";
import {
  ALLOWED_IMAGE_TYPES,
  MAX_FILE_SIZE,
  MAX_IMAGE_SIZE,
} from "@naab/shared/uploads";
import { type Infer, v } from "convex/values";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { ActionCtx } from "../_generated/server";
import { AppError, ERROR_CODES } from "../lib/errors";
import type { PermissionString } from "../lib/rbac/constants";
import { PERMISSIONS } from "../lib/rbac/constants";
import {
  buildClinicLogoKey,
  buildPatientPhotoKey,
  buildStockImageKey,
  buildUserAvatarKey,
} from "../lib/s3Keys";
import {
  IMMUTABLE_PUBLIC_ASSET_CACHE_CONTROL,
  buildPresignedPutObjectHeaders,
  headObject,
  presignPutObject,
  publicUrlForS3ObjectKey,
  safeDeleteObject,
} from "../lib/s3";
import { validateImageHeadMetadata } from "./storage";

const IMAGE_SIZES = {
  thumbnail: { width: 200, height: 200 },
  small: { width: 400, height: 400 },
  medium: { width: 800, height: 800 },
  large: { width: 1200, height: 1200 },
} as const;

export const uploadCategoryValidator = v.union(
  v.literal("patient-photo"),
  v.literal("user-avatar"),
  v.literal("organization-logo"),
  v.literal("stock-image"),
);

export type UploadCategory = Infer<typeof uploadCategoryValidator>;

export const uploadConfigValidator = v.object({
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

export const uploadUrlResultValidator = v.object({
  uploadUrl: v.string(),
  storageId: v.string(),
  uploadHeaders: v.record(v.string(), v.string()),
});

export const storedImageResultValidator = v.object({
  storageId: v.union(v.string(), v.null()),
  imageUrl: v.union(v.string(), v.null()),
});

export const storedLogoResultValidator = v.object({
  storageId: v.union(v.string(), v.null()),
  logoUrl: v.union(v.string(), v.null()),
});

export const storedPhotoResultValidator = v.object({
  storageId: v.union(v.string(), v.null()),
  photoUrl: v.union(v.string(), v.null()),
});

export const deletedStorageResultValidator = v.object({
  storageId: v.string(),
});

export interface ActionAuth {
  userId: Id<"users">;
  authSessionId: Id<"authSessions"> | null;
}

export function getUploadConfig() {
  return {
    enabled: true,
    maxFileSize: MAX_FILE_SIZE,
    maxImageSize: MAX_IMAGE_SIZE,
    allowedImageTypes: [...ALLOWED_IMAGE_TYPES],
    imageSizes: IMAGE_SIZES,
  };
}

export async function requireActionAuth(ctx: ActionCtx): Promise<ActionAuth> {
  const userId = await getAuthUserId(ctx);
  if (!userId) {
    throw new AppError(ERROR_CODES.UNAUTHENTICATED);
  }
  const authSessionId = await getAuthSessionId(ctx);

  return { userId, authSessionId: authSessionId ?? null };
}

function actionScopeArgs(auth: ActionAuth) {
  return {
    userId: auth.userId,
    authSessionId: auth.authSessionId,
  };
}

export async function requireClinicUploadPermission(
  ctx: ActionCtx,
  auth: ActionAuth,
  clinicIdArg: Id<"clinics"> | undefined,
  permission: PermissionString,
): Promise<void> {
  await ctx.runQuery(internal.internal.actionContext.requireClinicPermissionForAction, {
    ...actionScopeArgs(auth),
    clinicIdArg,
    permission,
  });
}

export async function requireOwnerClinicGate(
  ctx: ActionCtx,
  auth: ActionAuth,
  clinicIdArg: Id<"clinics"> | undefined,
  permission: PermissionString,
): Promise<Id<"clinics">> {
  const gate = await ctx.runQuery(
    internal.internal.actionContext.requireClinicPermissionForAction,
    {
      ...actionScopeArgs(auth),
      clinicIdArg,
      permission,
    },
  );
  if (!gate.isOwner) {
    throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
  }

  return gate.clinicId;
}

async function resolveClinicIdForUpload(
  ctx: ActionCtx,
  auth: ActionAuth,
  args: {
    category: UploadCategory;
    clinicId?: Id<"clinics">;
    patientId?: Id<"patients">;
  },
): Promise<Id<"clinics">> {
  switch (args.category) {
    case "patient-photo": {
      if (!args.patientId) {
        throw new AppError(ERROR_CODES.INTERNAL);
      }
      const scoped = await ctx.runQuery(
        internal.internal.actionContext.requirePatientUpdateAccessForAction,
        {
          ...actionScopeArgs(auth),
          clinicIdArg: args.clinicId,
          patientId: args.patientId,
        },
      );
      return scoped.clinicId;
    }
    case "stock-image": {
      const scoped = await ctx.runQuery(
        internal.internal.actionContext.requireStockUploadAccess,
        {
          ...actionScopeArgs(auth),
          clinicIdArg: args.clinicId,
        },
      );
      return scoped.clinicId;
    }
    case "user-avatar":
    case "organization-logo": {
      const scoped = await ctx.runQuery(
        internal.internal.actionContext.requireClinicPermissionForAction,
        {
          ...actionScopeArgs(auth),
          clinicIdArg: args.clinicId,
          permission: PERMISSIONS.UPLOADS_CREATE,
        },
      );
      return scoped.clinicId;
    }
  }
}

function buildUploadKey(
  category: UploadCategory,
  clinicId: Id<"clinics">,
  userId: Id<"users">,
  contentType: string,
  patientId?: Id<"patients">,
): string {
  switch (category) {
    case "patient-photo":
      return buildPatientPhotoKey(clinicId, patientId!, contentType);
    case "user-avatar":
      return buildUserAvatarKey(clinicId, userId, contentType);
    case "organization-logo":
      return buildClinicLogoKey(clinicId, contentType);
    case "stock-image":
      return buildStockImageKey(clinicId, contentType);
  }
}

export async function prepareGenerateUpload(
  ctx: ActionCtx,
  auth: ActionAuth,
  args: {
    category: UploadCategory;
    contentType: string;
    clinicId?: Id<"clinics">;
    patientId?: Id<"patients">;
  },
) {
  const clinicId = await resolveClinicIdForUpload(ctx, auth, args);
  const key = buildUploadKey(
    args.category,
    clinicId,
    auth.userId,
    args.contentType,
    args.patientId,
  );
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
}

function assertPublicAssetUrl(storageId: string): string {
  const url = publicUrlForS3ObjectKey(storageId);
  if (!url) {
    throw new AppError(ERROR_CODES.INTERNAL);
  }

  return url;
}

async function validateStoredImage(storageId: string): Promise<string> {
  const head = await headObject(storageId);
  validateImageHeadMetadata(head.contentType, head.contentLength);

  return assertPublicAssetUrl(storageId);
}

export async function deleteUploadedFile(
  ctx: ActionCtx,
  auth: ActionAuth,
  args: { clinicId?: Id<"clinics">; storageId: string },
) {
  await requireClinicUploadPermission(
    ctx,
    auth,
    args.clinicId,
    PERMISSIONS.UPLOADS_DELETE,
  );
  await safeDeleteObject(args.storageId);

  return { storageId: args.storageId };
}

export async function saveCurrentUserAvatar(
  ctx: ActionCtx,
  auth: ActionAuth,
  args: { clinicId?: Id<"clinics">; storageId: string },
) {
  await requireClinicUploadPermission(
    ctx,
    auth,
    args.clinicId,
    PERMISSIONS.UPLOADS_CREATE,
  );
  const imageUrl = await validateStoredImage(args.storageId);
  const previousKey = await ctx.runQuery(
    internal.internal.uploadsActions.getUserImageStorageKey,
    { userId: auth.userId },
  );
  await ctx.runMutation(internal.internal.uploadsActions.setUserAvatar, {
    userId: auth.userId,
    image: imageUrl,
    imageStorageId: args.storageId,
  });
  await safeDeleteObject(previousKey);

  return { storageId: args.storageId, imageUrl };
}

export async function removeCurrentUserAvatar(
  ctx: ActionCtx,
  auth: ActionAuth,
  args: { clinicId?: Id<"clinics"> },
) {
  await requireClinicUploadPermission(
    ctx,
    auth,
    args.clinicId,
    PERMISSIONS.UPLOADS_DELETE,
  );
  const previousKey = await ctx.runQuery(
    internal.internal.uploadsActions.getUserImageStorageKey,
    { userId: auth.userId },
  );
  await ctx.runMutation(internal.internal.uploadsActions.setUserAvatar, {
    userId: auth.userId,
    image: undefined,
    imageStorageId: undefined,
  });
  await safeDeleteObject(previousKey);

  return { storageId: null, imageUrl: null };
}

export async function saveClinicLogo(
  ctx: ActionCtx,
  auth: ActionAuth,
  args: { clinicId?: Id<"clinics">; storageId: string },
) {
  const clinicId = await requireOwnerClinicGate(
    ctx,
    auth,
    args.clinicId,
    PERMISSIONS.UPLOADS_CREATE,
  );
  const clinic = await ctx.runQuery(
    internal.internal.uploadsActions.getClinicLogoStorageKey,
    { clinicId },
  );
  if (!clinic) {
    throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
  }
  const logoUrl = await validateStoredImage(args.storageId);
  const previousKey = clinic.logoStorageId;
  await ctx.runMutation(internal.internal.uploadsActions.setClinicLogo, {
    clinicId,
    logo: logoUrl,
    logoStorageId: args.storageId,
  });
  await safeDeleteObject(previousKey);

  return { storageId: args.storageId, logoUrl };
}

export async function removeClinicLogo(
  ctx: ActionCtx,
  auth: ActionAuth,
  args: { clinicId?: Id<"clinics"> },
) {
  const clinicId = await requireOwnerClinicGate(
    ctx,
    auth,
    args.clinicId,
    PERMISSIONS.UPLOADS_DELETE,
  );
  const clinic = await ctx.runQuery(
    internal.internal.uploadsActions.getClinicLogoStorageKey,
    { clinicId },
  );
  if (!clinic) {
    throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
  }
  const previousKey = clinic.logoStorageId;
  await ctx.runMutation(internal.internal.uploadsActions.setClinicLogo, {
    clinicId,
    logo: undefined,
    logoStorageId: undefined,
  });
  await safeDeleteObject(previousKey);

  return { storageId: null, logoUrl: null };
}

export async function savePatientPhoto(
  ctx: ActionCtx,
  auth: ActionAuth,
  args: {
    clinicId?: Id<"clinics">;
    patientId: Id<"patients">;
    storageId: string;
  },
) {
  const { clinicId } = await ctx.runQuery(
    internal.internal.actionContext.requirePatientUpdateAccessForAction,
    {
      ...actionScopeArgs(auth),
      clinicIdArg: args.clinicId,
      patientId: args.patientId,
    },
  );
  const patient = await ctx.runQuery(
    internal.internal.uploadsActions.getPatientPhotoStorageKey,
    { clinicId, patientId: args.patientId },
  );
  if (!patient) {
    throw new AppError(ERROR_CODES.PATIENT_NOT_FOUND);
  }
  const photoUrl = await validateStoredImage(args.storageId);
  const previousKey = patient.photoStorageId;
  await ctx.runMutation(internal.internal.uploadsActions.setPatientPhoto, {
    patientId: args.patientId,
    photoUrl,
    photoStorageId: args.storageId,
  });
  await safeDeleteObject(previousKey);

  return { storageId: args.storageId, photoUrl };
}

export async function removePatientPhoto(
  ctx: ActionCtx,
  auth: ActionAuth,
  args: { clinicId?: Id<"clinics">; patientId: Id<"patients"> },
) {
  const { clinicId } = await ctx.runQuery(
    internal.internal.actionContext.requirePatientUpdateAccessForAction,
    {
      ...actionScopeArgs(auth),
      clinicIdArg: args.clinicId,
      patientId: args.patientId,
    },
  );
  const patient = await ctx.runQuery(
    internal.internal.uploadsActions.getPatientPhotoStorageKey,
    { clinicId, patientId: args.patientId },
  );
  if (!patient) {
    throw new AppError(ERROR_CODES.PATIENT_NOT_FOUND);
  }
  const previousKey = patient.photoStorageId;
  await ctx.runMutation(internal.internal.uploadsActions.setPatientPhoto, {
    patientId: args.patientId,
    photoUrl: undefined,
    photoStorageId: undefined,
  });
  await safeDeleteObject(previousKey);

  return { storageId: null, photoUrl: null };
}
