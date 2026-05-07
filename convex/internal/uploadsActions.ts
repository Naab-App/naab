import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { internalMutation, internalQuery } from "../_generated/server";
import { AppError, ERROR_CODES } from "../lib/errors";
import { now } from "../model/clinical/common";

export const getUserImageStorageKey = internalQuery({
  args: {
    userId: v.id("users"),
  },
  returns: v.union(v.string(), v.null()),
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);

    return user?.imageStorageId ?? null;
  },
});

export const applyUserAvatar = internalMutation({
  args: {
    userId: v.id("users"),
    image: v.string(),
    imageStorageId: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.userId, {
      image: args.image,
      imageStorageId: args.imageStorageId,
    });
  },
});

export const clearUserAvatar = internalMutation({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.userId, {
      image: undefined,
      imageStorageId: undefined,
    });
  },
});

export const getClinicForPatch = internalQuery({
  args: {
    clinicId: v.id("clinics"),
  },
  returns: v.union(
    v.object({
      logoStorageId: v.optional(v.string()),
    }),
    v.null(),
  ),
  handler: async (ctx, args) => {
    const clinic = await ctx.db.get(args.clinicId);
    if (!clinic) {
      return null;
    }

    return { logoStorageId: clinic.logoStorageId };
  },
});

export const applyClinicLogo = internalMutation({
  args: {
    clinicId: v.id("clinics"),
    logo: v.string(),
    logoStorageId: v.string(),
  },
  handler: async (ctx, args) => {
    const timestamp = now();
    await ctx.db.patch(args.clinicId, {
      logo: args.logo,
      logoStorageId: args.logoStorageId,
      updatedAt: timestamp,
    });
  },
});

export const clearClinicLogo = internalMutation({
  args: {
    clinicId: v.id("clinics"),
  },
  handler: async (ctx, args) => {
    const timestamp = now();
    await ctx.db.patch(args.clinicId, {
      logo: undefined,
      logoStorageId: undefined,
      updatedAt: timestamp,
    });
  },
});

export const getPatientForPatch = internalQuery({
  args: {
    clinicId: v.id("clinics"),
    patientId: v.id("patients"),
  },
  returns: v.union(
    v.object({
      photoStorageId: v.optional(v.string()),
    }),
    v.null(),
  ),
  handler: async (ctx, args) => {
    const patient = await ctx.db.get(args.patientId);
    if (
      !patient ||
      patient.clinicId !== args.clinicId ||
      patient.deletedAt !== undefined
    ) {
      return null;
    }

    return { photoStorageId: patient.photoStorageId };
  },
});

export const applyPatientPhoto = internalMutation({
  args: {
    patientId: v.id("patients"),
    photoUrl: v.string(),
    photoStorageId: v.string(),
  },
  handler: async (ctx, args) => {
    const timestamp = now();
    await ctx.db.patch(args.patientId, {
      photoUrl: args.photoUrl,
      photoStorageId: args.photoStorageId,
      updatedAt: timestamp,
    });
  },
});

export const clearPatientPhoto = internalMutation({
  args: {
    patientId: v.id("patients"),
  },
  handler: async (ctx, args) => {
    const patient = await ctx.db.get(args.patientId);
    if (!patient) {
      throw new AppError(ERROR_CODES.PATIENT_NOT_FOUND);
    }
    const timestamp = now();
    await ctx.db.patch(args.patientId, {
      photoUrl: undefined,
      photoStorageId: undefined,
      updatedAt: timestamp,
    });
  },
});
