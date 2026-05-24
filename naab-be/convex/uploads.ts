import { v } from "convex/values";
import { action } from "./_generated/server";
import { clinicQuery, requireClinicPermission } from "./functions";
import { PERMISSIONS } from "./lib/rbac/constants";
import {
  deleteUploadedFile,
  deletedStorageResultValidator,
  getUploadConfig,
  prepareGenerateUpload,
  removeClinicLogo as runRemoveClinicLogo,
  removeCurrentUserAvatar as runRemoveCurrentUserAvatar,
  removePatientPhoto as runRemovePatientPhoto,
  requireActionAuth,
  saveClinicLogo as runSaveClinicLogo,
  saveCurrentUserAvatar as runSaveCurrentUserAvatar,
  savePatientPhoto as runSavePatientPhoto,
  storedImageResultValidator,
  storedLogoResultValidator,
  storedPhotoResultValidator,
  uploadCategoryValidator,
  uploadConfigValidator,
  uploadUrlResultValidator,
} from "./model/uploads";

export const getConfig = clinicQuery({
  args: {},
  returns: uploadConfigValidator,
  handler: async (ctx) => {
    requireClinicPermission(ctx, PERMISSIONS.UPLOADS_READ);

    return getUploadConfig();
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
    const auth = await requireActionAuth(ctx);

    return prepareGenerateUpload(ctx, auth, args);
  },
});

export const deleteFile = action({
  args: {
    clinicId: v.optional(v.id("clinics")),
    storageId: v.string(),
  },
  returns: deletedStorageResultValidator,
  handler: async (ctx, args) => {
    const auth = await requireActionAuth(ctx);

    return deleteUploadedFile(ctx, auth, args);
  },
});

export const saveCurrentUserAvatar = action({
  args: {
    clinicId: v.optional(v.id("clinics")),
    storageId: v.string(),
  },
  returns: storedImageResultValidator,
  handler: async (ctx, args) => {
    const auth = await requireActionAuth(ctx);

    return runSaveCurrentUserAvatar(ctx, auth, args);
  },
});

export const removeCurrentUserAvatar = action({
  args: {
    clinicId: v.optional(v.id("clinics")),
  },
  returns: storedImageResultValidator,
  handler: async (ctx, args) => {
    const auth = await requireActionAuth(ctx);

    return runRemoveCurrentUserAvatar(ctx, auth, args);
  },
});

export const saveClinicLogo = action({
  args: {
    clinicId: v.optional(v.id("clinics")),
    storageId: v.string(),
  },
  returns: storedLogoResultValidator,
  handler: async (ctx, args) => {
    const auth = await requireActionAuth(ctx);

    return runSaveClinicLogo(ctx, auth, args);
  },
});

export const removeClinicLogo = action({
  args: {
    clinicId: v.optional(v.id("clinics")),
  },
  returns: storedLogoResultValidator,
  handler: async (ctx, args) => {
    const auth = await requireActionAuth(ctx);

    return runRemoveClinicLogo(ctx, auth, args);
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
    const auth = await requireActionAuth(ctx);

    return runSavePatientPhoto(ctx, auth, args);
  },
});

export const removePatientPhoto = action({
  args: {
    clinicId: v.optional(v.id("clinics")),
    patientId: v.id("patients"),
  },
  returns: storedPhotoResultValidator,
  handler: async (ctx, args) => {
    const auth = await requireActionAuth(ctx);

    return runRemovePatientPhoto(ctx, auth, args);
  },
});
