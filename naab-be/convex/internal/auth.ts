import {
  invalidateSessions,
  modifyAccountCredentials,
} from '@convex-dev/auth/server';
import type { GenericActionCtx, GenericDataModel } from 'convex/server';
import { v } from 'convex/values';
import { internalMutation } from '../_generated/server';
import { AppError, ERROR_CODES } from '../lib/errors';
import { validatePasswordRequirements } from '../model/auth/password';

export const recycleUnverifiedPasswordSignup = internalMutation({
  args: {
    email: v.string()
  },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    const account = await ctx.db
      .query('authAccounts')
      .withIndex('providerAndAccountId', (q) =>
        q.eq('provider', 'password').eq('providerAccountId', email)
      )
      .unique();

    if (!account) {
      return { recycled: false };
    }

    const user = await ctx.db.get(account.userId);
    const isVerified = !!(
      user?.emailVerificationTime || account.emailVerified
    );
    if (isVerified) {
      throw new AppError(ERROR_CODES.ACCOUNT_ALREADY_EXISTS);
    }

    const verificationCode = await ctx.db
      .query('authVerificationCodes')
      .withIndex('accountId', (q) => q.eq('accountId', account._id))
      .unique();
    if (verificationCode) {
      await ctx.db.delete(verificationCode._id);
    }

    await ctx.db.delete(account._id);

    if (!user) {
      return { recycled: true };
    }

    const remainingAccount = await ctx.db
      .query('authAccounts')
      .withIndex('userIdAndProvider', (q) => q.eq('userId', user._id))
      .first();
    if (remainingAccount) {
      return { recycled: true };
    }

    const session = await ctx.db
      .query('authSessions')
      .withIndex('userId', (q) => q.eq('userId', user._id))
      .first();
    if (session) {
      return { recycled: true };
    }

    const ownedClinic = await ctx.db
      .query('clinics')
      .withIndex('by_owner', (q) => q.eq('ownerId', user._id))
      .first();
    if (ownedClinic) {
      return { recycled: true };
    }

    const memberRecord = await ctx.db
      .query('clinicMembers')
      .withIndex('by_user', (q) => q.eq('userId', user._id))
      .first();
    if (memberRecord) {
      return { recycled: true };
    }

    await ctx.db.delete(user._id);
    return { recycled: true };
  }
});

/**
 * Ops-only: set password credential for an existing password provider account.
 * Run with deploy credentials, e.g. `node scripts/convex-cli.mjs run internal/auth:setPasswordForEmail --args '...'`.
 */
export const setPasswordForEmail = internalMutation({
  args: {
    email: v.string(),
    newPassword: v.string(),
  },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    validatePasswordRequirements(args.newPassword);

    const account = await ctx.db
      .query('authAccounts')
      .withIndex('providerAndAccountId', (q) =>
        q.eq('provider', 'password').eq('providerAccountId', email),
      )
      .unique();

    if (!account) {
      throw new AppError(ERROR_CODES.INVALID_CREDENTIALS);
    }

    const actionCtx = ctx as unknown as GenericActionCtx<GenericDataModel>;
    await modifyAccountCredentials(actionCtx, {
      provider: 'password',
      account: { id: email, secret: args.newPassword },
    });
    await invalidateSessions(actionCtx, { userId: account.userId });

    return { ok: true as const, userId: account.userId };
  },
});
