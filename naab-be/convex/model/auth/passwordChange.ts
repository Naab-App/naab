import {
  getAuthSessionId,
  invalidateSessions,
  modifyAccountCredentials
} from '@convex-dev/auth/server';
import type { GenericActionCtx, GenericDataModel } from 'convex/server';
import type { Doc, Id } from '../../_generated/dataModel';
import type { MutationCtx } from '../../_generated/server';
import { sha256Hex } from '../../lib/hash';
import { AppError, ERROR_CODES } from '../../lib/errors';
import {
  createNumericVerificationCode,
  VERIFICATION_CODE_MAX_AGE_SECONDS
} from './sesOtp';
import { validatePasswordRequirements, verifyUserPassword } from './password';

type ActionLikeCtx = GenericActionCtx<GenericDataModel>;

function asActionCtx(ctx: MutationCtx): ActionLikeCtx {
  return ctx as unknown as ActionLikeCtx;
}

export function normalizeUserEmail(value: string | undefined): string {
  const email = value?.trim().toLowerCase();
  if (!email) {
    throw new AppError(ERROR_CODES.EMAIL_REQUIRED);
  }

  return email;
}

async function findPasswordAccountByEmail(
  ctx: Pick<MutationCtx, 'db'>,
  email: string
) {
  return await ctx.db
    .query('authAccounts')
    .withIndex('providerAndAccountId', (q) =>
      q.eq('provider', 'password').eq('providerAccountId', email)
    )
    .unique();
}

export async function preparePasswordChangeOtp(
  ctx: MutationCtx,
  args: { userId: Id<'users'>; currentPassword: string }
): Promise<{ email: string; code: string }> {
  const currentUser = await ctx.db.get(args.userId);
  if (!currentUser) {
    throw new AppError(ERROR_CODES.UNAUTHENTICATED);
  }

  const email = normalizeUserEmail(currentUser.email);
  await verifyUserPassword(asActionCtx(ctx), currentUser, args.currentPassword);

  const passwordAccount = await findPasswordAccountByEmail(ctx, email);
  if (!passwordAccount || passwordAccount.userId !== args.userId) {
    throw new AppError(ERROR_CODES.INVALID_CREDENTIALS);
  }

  const existingCode = await ctx.db
    .query('authVerificationCodes')
    .withIndex('accountId', (q) => q.eq('accountId', passwordAccount._id))
    .unique();
  if (existingCode) {
    await ctx.db.delete(existingCode._id);
  }

  const code = createNumericVerificationCode();
  const expirationTime =
    Date.now() + VERIFICATION_CODE_MAX_AGE_SECONDS * 1000;
  await ctx.db.insert('authVerificationCodes', {
    accountId: passwordAccount._id,
    provider: 'ses-otp',
    code: sha256Hex(code),
    expirationTime,
    emailVerified: email
  });

  return { email, code };
}

export async function confirmPasswordChange(
  ctx: MutationCtx,
  args: {
    userId: Id<'users'>;
    currentUser: Doc<'users'>;
    code: string;
    newPassword: string;
  }
): Promise<void> {
  const email = normalizeUserEmail(args.currentUser.email);
  const sessionId = await getAuthSessionId(ctx);
  if (!sessionId) {
    throw new AppError(ERROR_CODES.UNAUTHENTICATED);
  }

  validatePasswordRequirements(args.newPassword);

  const passwordAccount = await findPasswordAccountByEmail(ctx, email);
  if (!passwordAccount || passwordAccount.userId !== args.userId) {
    throw new AppError(ERROR_CODES.INVALID_CREDENTIALS);
  }

  const codeHash = sha256Hex(args.code.trim());
  const verificationCode = await ctx.db
    .query('authVerificationCodes')
    .withIndex('code', (q) => q.eq('code', codeHash))
    .unique();
  if (!verificationCode) {
    throw new AppError(ERROR_CODES.INVALID_VERIFICATION_CODE);
  }

  await ctx.db.delete(verificationCode._id);
  if (
    verificationCode.accountId !== passwordAccount._id ||
    verificationCode.provider !== 'ses-otp' ||
    verificationCode.expirationTime < Date.now()
  ) {
    throw new AppError(ERROR_CODES.INVALID_VERIFICATION_CODE);
  }

  const actionCtx = asActionCtx(ctx);
  await modifyAccountCredentials(actionCtx, {
    provider: 'password',
    account: { id: email, secret: args.newPassword }
  });
  await invalidateSessions(actionCtx, {
    userId: args.userId,
    except: [sessionId]
  });
}
