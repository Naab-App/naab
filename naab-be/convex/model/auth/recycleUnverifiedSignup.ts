import type { Id } from '../../_generated/dataModel';
import type { MutationCtx } from '../../_generated/server';
import { AppError, ERROR_CODES } from '../../lib/errors';

export type RecycleUnverifiedPasswordSignupResult = {
  recycled: boolean;
};

async function userHasAssociations(
  ctx: Pick<MutationCtx, 'db'>,
  userId: Id<'users'>
): Promise<boolean> {
  const [remainingAccount, session, ownedClinic, memberRecord] =
    await Promise.all([
      ctx.db
        .query('authAccounts')
        .withIndex('userIdAndProvider', (q) => q.eq('userId', userId))
        .first(),
      ctx.db
        .query('authSessions')
        .withIndex('userId', (q) => q.eq('userId', userId))
        .first(),
      ctx.db
        .query('clinics')
        .withIndex('by_owner', (q) => q.eq('ownerId', userId))
        .first(),
      ctx.db
        .query('clinicMembers')
        .withIndex('by_user', (q) => q.eq('userId', userId))
        .first()
    ]);

  return !!(remainingAccount || session || ownedClinic || memberRecord);
}

export async function recycleUnverifiedPasswordSignup(
  ctx: MutationCtx,
  email: string
): Promise<RecycleUnverifiedPasswordSignupResult> {
  const normalizedEmail = email.trim().toLowerCase();
  const account = await ctx.db
    .query('authAccounts')
    .withIndex('providerAndAccountId', (q) =>
      q.eq('provider', 'password').eq('providerAccountId', normalizedEmail)
    )
    .unique();

  if (!account) {
    return { recycled: false };
  }

  const user = await ctx.db.get(account.userId);
  if (user?.emailVerificationTime || account.emailVerified) {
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

  if (user && !(await userHasAssociations(ctx, user._id))) {
    await ctx.db.delete(user._id);
  }

  return { recycled: true };
}
