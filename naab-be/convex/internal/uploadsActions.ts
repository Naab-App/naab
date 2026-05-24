import { v } from "convex/values";
import {
  internalAction,
  internalMutation,
  internalQuery,
} from "../_generated/server";
import { safeDeleteObject } from "../lib/s3";
import { now } from "../lib/time";

export const deleteStoredObject = internalAction({
  args: { key: v.string() },
  handler: async (_ctx, args) => {
    await safeDeleteObject(args.key);
  },
});

const optionalString = v.optional(v.string());

export const getUserImageStorageKey = internalQuery({
  args: { userId: v.id("users") },
  returns: v.union(v.string(), v.null()),
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);

    return user?.imageStorageId ?? null;
  },
});

export const setUserAvatar = internalMutation({
  args: {
    userId: v.id("users"),
    image: optionalString,
    imageStorageId: optionalString,
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await ctx.db.patch(args.userId, {
      image: args.image,
      imageStorageId: args.imageStorageId,
    });

    return null;
  },
});

export const getClinicLogoStorageKey = internalQuery({
  args: { clinicId: v.id("clinics") },
  returns: v.union(
    v.object({ logoStorageId: v.optional(v.string()) }),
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

export const setClinicLogo = internalMutation({
  args: {
    clinicId: v.id("clinics"),
    logo: optionalString,
    logoStorageId: optionalString,
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await ctx.db.patch(args.clinicId, {
      logo: args.logo,
      logoStorageId: args.logoStorageId,
      updatedAt: now(),
    });

    return null;
  },
});

export const getPatientPhotoStorageKey = internalQuery({
  args: {
    clinicId: v.id("clinics"),
    patientId: v.id("patients"),
  },
  returns: v.union(
    v.object({ photoStorageId: v.optional(v.string()) }),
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

export const setPatientPhoto = internalMutation({
  args: {
    patientId: v.id("patients"),
    photoUrl: optionalString,
    photoStorageId: optionalString,
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await ctx.db.patch(args.patientId, {
      photoUrl: args.photoUrl,
      photoStorageId: args.photoStorageId,
      updatedAt: now(),
    });

    return null;
  },
});