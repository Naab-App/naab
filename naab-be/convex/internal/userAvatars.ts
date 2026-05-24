import { v } from "convex/values";
import { internal } from "../_generated/api";
import { internalAction, internalMutation } from "../_generated/server";
import { buildGoogleAvatarImportKey } from "../lib/s3Keys";
import { publicUrlForS3ObjectKey, putObjectBytes, safeDeleteObject } from "../lib/s3";
import {
  MAX_IMAGE_SIZE,
  normaliseImageContentType,
  validateImageHeadMetadata,
} from "../model/storage";

function normaliseGooglePictureUrl(value: string): string | null {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    if (
      url.protocol !== "https:" ||
      (host !== "googleusercontent.com" && !host.endsWith(".googleusercontent.com"))
    ) {
      return null;
    }

    return url.toString();
  } catch {
    return null;
  }
}

export const finalizeGoogleAvatarImport = internalMutation({
  args: {
    userId: v.id("users"),
    imageStorageId: v.string(),
  },
  returns: v.boolean(),
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user || user.image || user.imageStorageId) {
      return false;
    }

    const imageUrl = publicUrlForS3ObjectKey(args.imageStorageId);
    if (!imageUrl) {
      return false;
    }

    await ctx.db.patch(args.userId, {
      image: imageUrl,
      imageStorageId: args.imageStorageId,
    });

    return true;
  },
});

export const importGoogleAvatar = internalAction({
  args: {
    userId: v.id("users"),
    pictureUrl: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    let storageKey: string | null = null;

    try {
      const pictureUrl = normaliseGooglePictureUrl(args.pictureUrl);
      if (!pictureUrl) {
        return null;
      }

      const response = await fetch(pictureUrl);
      if (!response.ok) {
        return null;
      }

      const contentType = normaliseImageContentType(
        response.headers.get("content-type"),
      );
      if (!contentType) {
        return null;
      }

      const headerLength = Number(response.headers.get("content-length"));
      if (
        Number.isFinite(headerLength) &&
        headerLength > MAX_IMAGE_SIZE
      ) {
        return null;
      }

      const bytes = await response.arrayBuffer();
      if (bytes.byteLength > MAX_IMAGE_SIZE) {
        return null;
      }

      validateImageHeadMetadata(contentType, bytes.byteLength);

      storageKey = buildGoogleAvatarImportKey(args.userId);
      await putObjectBytes({
        key: storageKey,
        body: new Uint8Array(bytes),
        contentType,
        cacheControl: "public, max-age=31536000, immutable",
      });

      const saved = await ctx.runMutation(
        internal.internal.userAvatars.finalizeGoogleAvatarImport,
        {
          userId: args.userId,
          imageStorageId: storageKey,
        },
      );

      if (!saved) {
        await safeDeleteObject(storageKey);
      }

      return null;
    } catch {
      await safeDeleteObject(storageKey);

      return null;
    }
  },
});
