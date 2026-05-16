import {
  getAuthSessionId,
  getAuthUserId,
  invalidateSessions,
  modifyAccountCredentials,
  retrieveAccount,
} from "@convex-dev/auth/server";
import { sha256 as rawSha256 } from "@oslojs/crypto/sha2";
import { encodeHexLowerCase } from "@oslojs/encoding";
import type { GenericActionCtx, GenericDataModel } from "convex/server";
import { v } from "convex/values";
import {
  applyTemporarySuperAdminBootstrap,
  isTemporaryBootstrapSuperAdminEmail,
} from "./model/superAdminBootstrap";
import { getCurrentUserId, getCurrentUserOrNull } from "./model/users";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import {
  action,
  internalMutation,
  query,
  type MutationCtx,
} from "./_generated/server";
import { authedMutation } from "./functions";
import { sendSesEmail } from "./lib/email/ses";
import { createVerificationCodeEmail } from "./lib/email/templates";
import { AppError, ERROR_CODES } from "./lib/errors";
import {
  VERIFICATION_CODE_MAX_AGE_SECONDS,
  createNumericVerificationCode,
} from "./model/auth/sesOtp";
import { validatePasswordRequirements } from "./model/auth/password";

function normalizeEmail(value: string | undefined): string {
  const email = value?.trim().toLowerCase();
  if (!email) {
    throw new AppError(ERROR_CODES.EMAIL_REQUIRED);
  }

  return email;
}

function requireCurrentPassword(value: string | undefined): string {
  const password = value?.trim();
  if (!password) {
    throw new AppError(ERROR_CODES.PASSWORD_REQUIRED);
  }

  return password;
}

async function sha256(input: string) {
  return encodeHexLowerCase(rawSha256(new TextEncoder().encode(input)));
}

async function findPasswordAccountByEmail(
  ctx: Pick<MutationCtx, "db">,
  email: string,
) {
  return await ctx.db
    .query("authAccounts")
    .withIndex("providerAndAccountId", (q) =>
      q.eq("provider", "password").eq("providerAccountId", email),
    )
    .unique();
}

async function verifyPasswordAccount(
  ctx: GenericActionCtx<GenericDataModel>,
  currentUser: Doc<"users">,
  email: string,
  currentPassword: string,
): Promise<Id<"authAccounts">> {
  const result = await retrieveAccount(ctx, {
    provider: "password",
    account: {
      id: email,
      secret: currentPassword,
    },
  });

  if (result.user._id !== currentUser._id) {
    throw new AppError(ERROR_CODES.INVALID_CREDENTIALS);
  }

  return result.account._id as Id<"authAccounts">;
}

const currentUserValidator = v.object({
  _id: v.id('users'),
  _creationTime: v.number(),
  name: v.optional(v.string()),
  image: v.optional(v.string()),
  imageStorageId: v.optional(v.string()),
  email: v.optional(v.string()),
  emailVerificationTime: v.optional(v.number()),
  phone: v.optional(v.string()),
  phoneVerificationTime: v.optional(v.number()),
  isAnonymous: v.optional(v.boolean()),
  isSuperAdmin: v.optional(v.boolean()),
  firstName: v.optional(v.string()),
  lastName: v.optional(v.string()),
  activeClinicId: v.optional(v.id('clinics')),
  lastSeenAt: v.optional(v.number()),
  notificationsReadAt: v.optional(v.number()),
  archivedAt: v.optional(v.number()),
  archivedByUserId: v.optional(v.id('users')),
  archiveReason: v.optional(v.string())
});

const authAccountValidator = v.object({
  providerId: v.string(),
  providerAccountId: v.string()
});

export const getCurrentUser = query({
  args: {},
  returns: v.union(currentUserValidator, v.null()),
  handler: async (ctx) => {
    const user = await getCurrentUserOrNull(ctx);
    return user ? applyTemporarySuperAdminBootstrap(user) : null;
  },
});

export const listCurrentUserAuthAccounts = query({
  args: {},
  returns: v.array(authAccountValidator),
  handler: async (ctx) => {
    const userId = await getCurrentUserId(ctx);
    if (!userId) {
      return [];
    }

    const accounts = await ctx.db
      .query("authAccounts")
      .withIndex("userIdAndProvider", (q) => q.eq("userId", userId))
      .collect();

    return accounts.map((account) => ({
      providerId: account.provider,
      providerAccountId: account.providerAccountId,
    }));
  },
});

export const touchLastSeen = authedMutation({
  args: {},
  returns: v.object({
    lastSeenAt: v.number(),
  }),
  handler: async (ctx) => {
    const now = Date.now();
    const raw = await ctx.db.get(ctx.userId);
    const patch: { isSuperAdmin?: boolean; lastSeenAt: number } = {
      lastSeenAt: now,
    };
    if (
      raw &&
      raw.isSuperAdmin !== true &&
      isTemporaryBootstrapSuperAdminEmail(raw.email)
    ) {
      patch.isSuperAdmin = true;
    }

    await ctx.db.patch(ctx.userId, patch);

    return { lastSeenAt: now };
  },
});

export const preparePasswordChangeOtp = internalMutation({
  args: {
    userId: v.id("users"),
    currentPassword: v.string(),
  },
  handler: async (ctx, args) => {
    const currentUser = await ctx.db.get(args.userId);
    if (!currentUser) {
      throw new AppError(ERROR_CODES.UNAUTHENTICATED);
    }
    const email = normalizeEmail(currentUser.email);

    let accountId: Id<"authAccounts">;
    try {
      accountId = await verifyPasswordAccount(
        ctx as unknown as GenericActionCtx<GenericDataModel>,
        currentUser,
        email,
        requireCurrentPassword(args.currentPassword),
      );
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError(ERROR_CODES.INVALID_CREDENTIALS);
    }

    const existingCode = await ctx.db
      .query("authVerificationCodes")
      .withIndex("accountId", (q) => q.eq("accountId", accountId))
      .unique();
    if (existingCode) {
      await ctx.db.delete(existingCode._id);
    }

    const code = createNumericVerificationCode();
    const expirationTime =
      Date.now() + VERIFICATION_CODE_MAX_AGE_SECONDS * 1000;
    await ctx.db.insert("authVerificationCodes", {
      accountId,
      provider: "ses-otp",
      code: await sha256(code),
      expirationTime,
      emailVerified: email,
    });

    return { email, code, expirationTime };
  },
});

export const requestPasswordChangeOtp = action({
  args: {
    currentPassword: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new AppError(ERROR_CODES.UNAUTHENTICATED);
    }

    const result = await ctx.runMutation(
      internal.users.preparePasswordChangeOtp,
      {
        userId,
        currentPassword: args.currentPassword,
      },
    );
    const message = createVerificationCodeEmail({ code: result.code });
    await sendSesEmail({
      to: result.email,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
  },
});

export const confirmPasswordChange = authedMutation({
  args: {
    code: v.string(),
    newPassword: v.string(),
  },
  handler: async (ctx, args) => {
    const email = normalizeEmail(ctx.currentUser.email);
    const sessionId = await getAuthSessionId(ctx);
    if (!sessionId) {
      throw new AppError(ERROR_CODES.UNAUTHENTICATED);
    }

    validatePasswordRequirements(args.newPassword);

    const passwordAccount = await findPasswordAccountByEmail(ctx, email);
    if (!passwordAccount || passwordAccount.userId !== ctx.userId) {
      throw new AppError(ERROR_CODES.INVALID_CREDENTIALS);
    }

    const codeHash = await sha256(args.code.trim());
    const verificationCode = await ctx.db
      .query("authVerificationCodes")
      .withIndex("code", (q) => q.eq("code", codeHash))
      .unique();
    if (!verificationCode) {
      throw new AppError(ERROR_CODES.INVALID_VERIFICATION_CODE);
    }

    await ctx.db.delete(verificationCode._id);
    if (
      verificationCode.accountId !== passwordAccount._id ||
      verificationCode.provider !== "ses-otp" ||
      verificationCode.expirationTime < Date.now()
    ) {
      throw new AppError(ERROR_CODES.INVALID_VERIFICATION_CODE);
    }

    await modifyAccountCredentials(
      ctx as unknown as GenericActionCtx<GenericDataModel>,
      {
        provider: "password",
        account: { id: email, secret: args.newPassword },
      },
    );
    await invalidateSessions(
      ctx as unknown as GenericActionCtx<GenericDataModel>,
      {
        userId: ctx.userId,
        except: [sessionId],
      },
    );
  },
});
