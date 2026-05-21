import { v } from 'convex/values';
import { internalMutation } from '../_generated/server';
import { AppError, ERROR_CODES } from '../lib/errors';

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
