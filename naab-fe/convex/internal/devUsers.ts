import {
  createAccount,
  invalidateSessions,
  modifyAccountCredentials,
} from "@convex-dev/auth/server";
import type { GenericActionCtx, GenericDataModel } from "convex/server";
import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { internalMutation, type MutationCtx } from "../_generated/server";
import { AppError, ERROR_CODES } from "../lib/errors";
import { validatePasswordRequirements } from "../model/auth/password";

function deriveProfileNames(email: string): {
  firstName: string;
  lastName: string;
  name: string;
} {
  const rawLocal = email.trim().split("@")[0];
  const local =
    rawLocal?.replace(/[^\p{L}\p{N}_-]/gu, "").replace(/^$/, "user") ?? "user";

  const firstName =
    local.length > 0 ? local.slice(0, 1).toUpperCase() + local.slice(1) : "User";

  const lastName = "User";
  const name = `${firstName} ${lastName}`.trim();
  return { firstName, lastName, name };
}

function asGenericAuthMutation(ctx: MutationCtx) {
  return ctx as unknown as GenericActionCtx<GenericDataModel>;
}

async function markEmailVerified(args: {
  ctx: MutationCtx;
  userId: Id<"users">;
  passwordAccountId: Id<"authAccounts">;
  email: string;
}) {
  const verifiedAt = Date.now();
  await args.ctx.db.patch(args.passwordAccountId, {
    emailVerified: args.email,
  });
  await args.ctx.db.patch(args.userId, {
    emailVerificationTime: verifiedAt,
  });
}

/**
 * Local / ops tooling: ensures a verified email+password Convex Auth user exists.
 *
 * From repo root:
 * `node scripts/convex-cli.mjs run --push internal/devUsers:seedVerifiedPasswordUser '{"email":"...","password":"..."}'`
 */
export const seedVerifiedPasswordUser = internalMutation({
  args: {
    email: v.string(),
    password: v.string(),
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
  },
  returns: v.object({
    userId: v.id("users"),
    existed: v.boolean(),
  }),
  handler: async (ctx, args) => {
    const normalizedEmail = args.email.trim().toLowerCase();
    validatePasswordRequirements(args.password);

    const inferred = deriveProfileNames(normalizedEmail);
    const customFirst = args.firstName?.trim();
    const customLast = args.lastName?.trim();
    const firstName =
      customFirst && customFirst.length > 0 ? customFirst : inferred.firstName;
    const lastName =
      customLast && customLast.length > 0 ? customLast : inferred.lastName;
    const nameFromCustom =
      [customFirst, customLast].filter(
        (p): p is string => typeof p === "string" && p.length > 0,
      ).length > 0
        ? [customFirst, customLast]
            .filter((p): p is string => typeof p === "string" && p.length > 0)
            .join(" ")
        : undefined;
    const name = nameFromCustom ?? `${firstName} ${lastName}`.trim();

    const profile = {
      email: normalizedEmail,
      firstName,
      lastName,
      name,
    };

    const genericAuth = asGenericAuthMutation(ctx);

    const existingAccount = await ctx.db
      .query("authAccounts")
      .withIndex("providerAndAccountId", (q) =>
        q.eq("provider", "password").eq("providerAccountId", normalizedEmail),
      )
      .unique();

    if (existingAccount) {
      const userDoc = await ctx.db.get(existingAccount.userId);
      if (!userDoc) {
        throw new AppError(ERROR_CODES.USER_NOT_FOUND);
      }

      await modifyAccountCredentials(genericAuth, {
        provider: "password",
        account: { id: normalizedEmail, secret: args.password },
      });

      await markEmailVerified({
        ctx,
        userId: existingAccount.userId,
        passwordAccountId: existingAccount._id,
        email: normalizedEmail,
      });

      await ctx.db.patch(existingAccount.userId, {
        firstName: typeof userDoc.firstName === "string" && userDoc.firstName.trim().length > 0 ? userDoc.firstName : profile.firstName,
        lastName: typeof userDoc.lastName === "string" && userDoc.lastName.trim().length > 0 ? userDoc.lastName : profile.lastName,
        name: typeof userDoc.name === "string" && userDoc.name.trim().length > 0 ? userDoc.name : profile.name,
      });

      await invalidateSessions(genericAuth, { userId: existingAccount.userId });
      return { userId: existingAccount.userId, existed: true };
    }

    const created = await createAccount(genericAuth, {
      provider: "password",
      account: { id: normalizedEmail, secret: args.password },
      profile,
      shouldLinkViaEmail: true,
      shouldLinkViaPhone: false,
    });

    await markEmailVerified({
      ctx,
      userId: created.user._id,
      passwordAccountId: created.account._id,
      email: normalizedEmail,
    });

    return { userId: created.user._id, existed: false };
  },
});
